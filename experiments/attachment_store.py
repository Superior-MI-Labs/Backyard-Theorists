"""RS1 disposable Nexus attachment experiment. Synthetic data only.

Not a runtime, upload endpoint, auth implementation, media validator, or provider
adapter. A test harness supplies a private temporary directory and fictional
scope. Only two internally generated raster fixtures can enter the store.
"""
from contextlib import contextmanager
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path
import os
import re
import sqlite3
import struct
import uuid
import zlib


def _png(rgb):
    def chunk(kind, data):
        return (struct.pack(">I", len(data)) + kind + data
                + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff))
    return (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(b"\x00" + bytes(rgb)))
            + chunk(b"IEND", b""))


FIXTURES = {"blue": _png((20, 100, 180)), "gold": _png((220, 150, 35))}
MAX_BYTES = max(map(len, FIXTURES.values()))
SCOPES = ("fixture-a", "fixture-b")
REQUEST = re.compile(r"[a-z0-9][a-z0-9-]{0,63}\Z")
UUID = re.compile(r"[0-9a-f]{32}\Z")
MAX_ATTEMPTS = 128


class FixtureError(Exception):
    """Bounded, non-disclosing error category."""


@dataclass(frozen=True)
class Receipt:
    file_id: str
    revision: str
    state: str


class AttachmentStore:
    """Local two-store mechanism, serialized by the metadata DB in this fixture.

    The filesystem simulates an independent byte store. SQLite is not a proposed
    production database or shared auth store. No file or scope comes from the
    real world; no public API or default persistent directory is provided.
    """

    def __init__(self, root, *, scope_limit=MAX_BYTES * 3,
                 total_limit=MAX_BYTES * 6):
        if (type(scope_limit) is not int or type(total_limit) is not int
                or not 0 < scope_limit <= total_limit <= MAX_BYTES * MAX_ATTEMPTS):
            raise FixtureError("invalid-budget")
        self.scope_limit, self.total_limit = scope_limit, total_limit
        self.objects = Path(root) / "objects"
        self.objects.mkdir(mode=0o700, exist_ok=True)
        self.db = sqlite3.connect(Path(root) / "metadata.sqlite",
                                  isolation_level=None, timeout=2)
        self.db.row_factory = sqlite3.Row
        self.db.execute("PRAGMA foreign_keys=ON")
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS files(
              id TEXT PRIMARY KEY, scope TEXT NOT NULL,
              current_revision TEXT NOT NULL, deleted INTEGER NOT NULL DEFAULT 0
                CHECK(deleted IN (0,1)));
            CREATE TABLE IF NOT EXISTS attempts(
              scope TEXT NOT NULL, operation TEXT NOT NULL,
              file_id TEXT NOT NULL, revision TEXT UNIQUE NOT NULL,
              base_revision TEXT, fixture TEXT NOT NULL,
              size INTEGER NOT NULL CHECK(size > 0), digest TEXT NOT NULL,
              state TEXT NOT NULL CHECK(state IN
                  ('pending','ready','cancelled','conflict','deleted')),
              purged INTEGER NOT NULL DEFAULT 0 CHECK(purged IN (0,1)),
              PRIMARY KEY(scope,operation));
            CREATE INDEX IF NOT EXISTS attempts_file_scope
              ON attempts(scope,file_id);
        """)

    def close(self):
        self.db.close()

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()

    @contextmanager
    def _transaction(self):
        self.db.execute("BEGIN IMMEDIATE")
        try:
            yield
            self.db.execute("COMMIT")
        except BaseException:
            if self.db.in_transaction:
                self.db.execute("ROLLBACK")
            raise

    def _scope(self, scope):
        if scope not in SCOPES:
            raise FixtureError("unavailable")

    def _operation(self, operation):
        if not isinstance(operation, str) or not REQUEST.fullmatch(operation):
            raise FixtureError("invalid-operation")

    def _path(self, revision):
        if not isinstance(revision, str) or not UUID.fullmatch(revision):
            raise FixtureError("unavailable")
        return self.objects / revision

    def _file(self, scope, file_id):
        if not isinstance(file_id, str) or not UUID.fullmatch(file_id):
            raise FixtureError("unavailable")
        row = self.db.execute(
            "SELECT * FROM files WHERE scope=? AND id=? AND deleted=0",
            (scope, file_id)).fetchone()
        if row is None:
            raise FixtureError("unavailable")
        return row

    def _attempt(self, scope, operation):
        row = self.db.execute(
            "SELECT * FROM attempts WHERE scope=? AND operation=?",
            (scope, operation)).fetchone()
        if row is None:
            raise FixtureError("unavailable")
        return row

    @staticmethod
    def _receipt(row):
        return Receipt(row["file_id"], row["revision"], row["state"])

    def _payload(self, row):
        # Reading bounded bytes from the simulated private object store is
        # distinct from verifying the metadata transaction. No stale fallback.
        try:
            with self._path(row["revision"]).open("rb") as stream:
                data = stream.read(MAX_BYTES + 1)
        except OSError:
            raise FixtureError("unavailable") from None
        if len(data) != row["size"] or sha256(data).hexdigest() != row["digest"]:
            raise FixtureError("unavailable")
        return data

    def reserve(self, scope, operation, fixture, *, file_id=None,
                expected_revision=None):
        """Reserve before staging; repeat only the identical scoped intent."""
        self._scope(scope)
        self._operation(operation)
        if not isinstance(fixture, str) or fixture not in FIXTURES:
            raise FixtureError("unsupported-fixture")
        if (file_id is None) != (expected_revision is None):
            raise FixtureError("invalid-revision")
        payload = FIXTURES[fixture]
        with self._transaction():
            prior = self.db.execute(
                "SELECT * FROM attempts WHERE scope=? AND operation=?",
                (scope, operation)).fetchone()
            if prior:
                prior_target = prior["file_id"] if prior["base_revision"] else None
                if ((prior_target, prior["base_revision"], prior["fixture"])
                        != (file_id, expected_revision, fixture)):
                    raise FixtureError("operation-conflict")
                return self._receipt(prior)
            if file_id is not None:
                current = self._file(scope, file_id)
                if current["current_revision"] != expected_revision:
                    raise FixtureError("revision-conflict")
            count, total = self.db.execute(
                "SELECT COUNT(*),COALESCE(SUM(CASE WHEN purged=0 THEN size ELSE 0 END),0) FROM attempts"
            ).fetchone()
            scoped = self.db.execute(
                "SELECT COALESCE(SUM(size),0) FROM attempts WHERE scope=? AND purged=0",
                (scope,)).fetchone()[0]
            if (count >= MAX_ATTEMPTS or scoped + len(payload) > self.scope_limit
                    or total + len(payload) > self.total_limit):
                raise FixtureError("quota")
            file_id = file_id or uuid.uuid4().hex
            revision = uuid.uuid4().hex
            self.db.execute(
                """INSERT INTO attempts(scope,operation,file_id,revision,base_revision,
                        fixture,size,digest,state) VALUES(?,?,?,?,?,?,?,?,'pending')""",
                (scope, operation, file_id, revision, expected_revision, fixture,
                 len(payload), sha256(payload).hexdigest()))
            return Receipt(file_id, revision, "pending")

    def stage(self, scope, operation):
        """Durably stage only fixed generated bytes; never accepts a user's path."""
        self._scope(scope)
        self._operation(operation)
        with self._transaction():
            row = self._attempt(scope, operation)
            if row["state"] != "pending":
                return self._receipt(row)
            target = self._path(row["revision"])
            if target.exists():
                self._payload(row)
                return self._receipt(row)
            # An interrupted stage can leave its own partial object. The
            # deterministic temporary name is derived only from this reserved
            # revision in the private fixture directory, never from a user.
            temp = self.objects / (".staging-" + row["revision"])
            temp.unlink(missing_ok=True)
            try:
                with temp.open("xb") as stream:
                    stream.write(FIXTURES[row["fixture"]])
                    stream.flush()
                    os.fsync(stream.fileno())
                os.replace(temp, target)
            finally:
                temp.unlink(missing_ok=True)
            # No ready metadata is created here: process failure after this
            # step is a deliberately testable gap between the stores.
            return self._receipt(row)

    def finalize(self, scope, operation):
        """Commit one verified revision or record a conflict without overwriting."""
        self._scope(scope)
        self._operation(operation)
        with self._transaction():
            row = self._attempt(scope, operation)
            if row["state"] != "pending":
                return self._receipt(row)
            current = self.db.execute(
                "SELECT * FROM files WHERE id=? AND scope=?",
                (row["file_id"], scope)).fetchone()
            if ((row["base_revision"] is None and current is not None)
                    or (row["base_revision"] is not None
                        and (current is None or current["deleted"]
                             or current["current_revision"] != row["base_revision"]))):
                self.db.execute(
                    "UPDATE attempts SET state='conflict' WHERE scope=? AND operation=?",
                    (scope, operation))
                return Receipt(row["file_id"], row["revision"], "conflict")
            self._payload(row)
            if current is None:
                self.db.execute("INSERT INTO files(id,scope,current_revision) VALUES(?,?,?)",
                                (row["file_id"], scope, row["revision"]))
            else:
                self.db.execute("UPDATE files SET current_revision=? WHERE id=? AND scope=?",
                                (row["revision"], row["file_id"], scope))
            self.db.execute("UPDATE attempts SET state='ready' WHERE scope=? AND operation=?",
                            (scope, operation))
            return Receipt(row["file_id"], row["revision"], "ready")

    def receipt(self, scope, operation):
        self._scope(scope)
        self._operation(operation)
        with self._transaction():
            return self._receipt(self._attempt(scope, operation))

    def read(self, scope, file_id, revision=None):
        """Resolve owner-scoped current or pinned revision; never stage contents."""
        self._scope(scope)
        with self._transaction():
            file = self._file(scope, file_id)
            target = file["current_revision"] if revision is None else revision
            if not isinstance(target, str) or not UUID.fullmatch(target):
                raise FixtureError("unavailable")
            row = self.db.execute(
                """SELECT * FROM attempts WHERE scope=? AND file_id=?
                   AND revision=? AND state='ready' AND purged=0""",
                (scope, file_id, target)).fetchone()
            if row is None:
                raise FixtureError("unavailable")
            return self._payload(row)

    def cancel(self, scope, operation):
        self._scope(scope)
        self._operation(operation)
        with self._transaction():
            row = self._attempt(scope, operation)
            if row["state"] == "pending":
                self.db.execute(
                    "UPDATE attempts SET state='cancelled' WHERE scope=? AND operation=?",
                    (scope, operation))
                return Receipt(row["file_id"], row["revision"], "cancelled")
            return self._receipt(row)

    def delete(self, scope, file_id, *, expected_revision):
        """Invalidate visibility first. Purge is separate, recoverable work."""
        self._scope(scope)
        if not isinstance(file_id, str) or not UUID.fullmatch(file_id):
            raise FixtureError("unavailable")
        with self._transaction():
            row = self.db.execute(
                "SELECT * FROM files WHERE scope=? AND id=?", (scope, file_id)
            ).fetchone()
            if row is None:
                raise FixtureError("unavailable")
            if row["current_revision"] != expected_revision:
                raise FixtureError("revision-conflict")
            if not row["deleted"]:
                self.db.execute("UPDATE files SET deleted=1 WHERE scope=? AND id=?",
                                (scope, file_id))
                self.db.execute(
                    """UPDATE attempts SET state='deleted'
                       WHERE scope=? AND file_id=? AND state IN ('pending','ready')""",
                    (scope, file_id))

    def purge_terminal(self):
        """Maintenance in the test harness only; no content/foreign path output.

        Terminal quota remains charged until removal succeeds. Lost response
        after unlink is safely reconciled by the next invocation.
        """
        with self._transaction():
            rows = self.db.execute(
                """SELECT revision FROM attempts
                   WHERE state IN ('cancelled','conflict','deleted') AND purged=0"""
            ).fetchall()
            for row in rows:
                self._path(row["revision"]).unlink(missing_ok=True)
                (self.objects / (".staging-" + row["revision"])).unlink(missing_ok=True)
                self.db.execute("UPDATE attempts SET purged=1 WHERE revision=?",
                                (row["revision"],))
            return len(rows)
