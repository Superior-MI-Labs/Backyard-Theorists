"""RS1 synthetic two-store tests. No user files, account, network or provider."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tempfile
import subprocess
import sys
import threading
import unittest

from experiments.attachment_store import AttachmentStore, FIXTURES, MAX_BYTES, FixtureError


class AttachmentStoreTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def save(self, store, scope="fixture-a", op="save", fixture="blue", **kw):
        pending = store.reserve(scope, op, fixture, **kw)
        self.assertEqual(pending.state, "pending")
        self.assertEqual(store.stage(scope, op), pending)
        result = store.finalize(scope, op)
        self.assertEqual(result.state, "ready")
        return result

    def expect_error(self, code, operation, *args, **kw):
        with self.assertRaisesRegex(FixtureError, "^" + code + "$"):
            operation(*args, **kw)

    def test_pending_is_private_and_restart_reconciles(self):
        with AttachmentStore(self.root) as store:
            pending = store.reserve("fixture-a", "save", "blue")
            self.expect_error("unavailable", store.read, "fixture-a", pending.file_id)
            self.expect_error("unavailable", store.read, "fixture-b", pending.file_id)
            self.expect_error("unavailable", store.finalize, "fixture-a", "save")
            self.assertEqual(store.receipt("fixture-a", "save"), pending)
            store.stage("fixture-a", "save")
            self.expect_error("unavailable", store.read, "fixture-a", pending.file_id)
        with AttachmentStore(self.root) as store:
            ready = store.finalize("fixture-a", "save")
            self.assertEqual(ready.file_id, pending.file_id)
            self.assertEqual(ready.revision, pending.revision)
            self.assertEqual(store.read("fixture-a", ready.file_id), FIXTURES["blue"])
            self.assertEqual(store.finalize("fixture-a", "save"), ready)
        with AttachmentStore(self.root) as store:
            self.assertEqual(store.reserve("fixture-a", "save", "blue"), ready)
            self.assertEqual(store.read("fixture-a", ready.file_id), FIXTURES["blue"])

    def test_abrupt_process_exit_after_stage(self):
        # Real separate interpreter, no close/cleanup of SQLite connection.
        source = """
from experiments.attachment_store import AttachmentStore
import os, sys
store = AttachmentStore(sys.argv[1])
store.reserve("fixture-a", "process", "gold")
store.stage("fixture-a", "process")
os._exit(0)
"""
        subprocess.run([sys.executable, "-c", source, str(self.root)],
                       cwd=Path(__file__).resolve().parents[1], check=True, timeout=10)
        with AttachmentStore(self.root) as store:
            receipt = store.receipt("fixture-a", "process")
            self.assertEqual(receipt.state, "pending")
            self.expect_error("unavailable", store.read, "fixture-a", receipt.file_id)
            ready = store.finalize("fixture-a", "process")
            self.assertEqual(store.read("fixture-a", ready.file_id), FIXTURES["gold"])

    def test_partial_stage_recovery_and_terminal_cleanup(self):
        with AttachmentStore(self.root) as store:
            pending = store.reserve("fixture-a", "save", "blue")
            partial = self.root / "objects" / (".staging-" + pending.revision)
            partial.write_bytes(b"partial")
        with AttachmentStore(self.root) as store:
            store.stage("fixture-a", "save")
            self.assertFalse(partial.exists())
            ready = store.finalize("fixture-a", "save")
            self.assertEqual(store.read("fixture-a", ready.file_id), FIXTURES["blue"])
            cancelled = store.reserve("fixture-a", "cancel", "gold")
            junk = self.root / "objects" / (".staging-" + cancelled.revision)
            junk.write_bytes(b"partial")
            store.cancel("fixture-a", "cancel")
            self.assertEqual(store.purge_terminal(), 1)
            self.assertFalse(junk.exists())

    def test_scoped_receipts_and_reads(self):
        with AttachmentStore(self.root) as store:
            first = self.save(store)
            other = self.save(store, "fixture-b", "save", "gold")
            self.assertNotEqual(first.file_id, other.file_id)
            self.assertNotEqual(first.revision, other.revision)
            for scope, foreign in [("fixture-b", first), ("fixture-a", other)]:
                self.expect_error("unavailable", store.read, scope, foreign.file_id)
                self.expect_error("unavailable", store.read, scope, foreign.file_id, foreign.revision)
                self.expect_error("unavailable", store.delete, scope, foreign.file_id,
                                  expected_revision=foreign.revision)
                self.expect_error("unavailable", store.reserve, scope, "replace", "blue",
                                  file_id=foreign.file_id, expected_revision=foreign.revision)
            self.expect_error("unavailable", store.read, "unknown", first.file_id)
            self.expect_error("unavailable", store.read, "fixture-a", first.file_id, other.revision)
            self.expect_error("unavailable", store.receipt, "fixture-a", "unknown")

    def test_idempotency_and_pinned_revision(self):
        with AttachmentStore(self.root) as store:
            first = self.save(store)
            self.expect_error("operation-conflict", store.reserve, "fixture-a", "save", "gold")
            second = self.save(store, op="replace", fixture="gold",
                               file_id=first.file_id, expected_revision=first.revision)
            self.assertEqual(second.file_id, first.file_id)
            self.assertNotEqual(second.revision, first.revision)
            self.assertEqual(store.read("fixture-a", first.file_id), FIXTURES["gold"])
            self.assertEqual(store.read("fixture-a", first.file_id, first.revision), FIXTURES["blue"])
            self.expect_error("revision-conflict", store.reserve, "fixture-a", "stale", "blue",
                              file_id=first.file_id, expected_revision=first.revision)
            self.assertEqual(store.reserve("fixture-a", "replace", "gold",
                              file_id=first.file_id, expected_revision=first.revision), second)

    def test_competing_revision_does_not_overwrite(self):
        with AttachmentStore(self.root) as store:
            first = self.save(store)
            for op, fixture in [("left", "gold"), ("right", "blue")]:
                store.reserve("fixture-a", op, fixture, file_id=first.file_id,
                              expected_revision=first.revision)
                store.stage("fixture-a", op)
        barrier = threading.Barrier(2)
        def commit(op):
            with AttachmentStore(self.root) as store:
                barrier.wait(timeout=5)
                return store.finalize("fixture-a", op)
        with ThreadPoolExecutor(max_workers=2) as workers:
            receipts = list(workers.map(commit, ["left", "right"]))
        self.assertEqual(sorted(x.state for x in receipts), ["conflict", "ready"])
        winner = next(x for x in receipts if x.state == "ready")
        loser = next(x for x in receipts if x.state == "conflict")
        with AttachmentStore(self.root) as store:
            self.assertEqual(store.read("fixture-a", first.file_id),
                             store.read("fixture-a", first.file_id, winner.revision))
            self.expect_error("unavailable", store.read, "fixture-a", first.file_id, loser.revision)
            self.assertEqual(store.purge_terminal(), 1)
            self.assertEqual(store.purge_terminal(), 0)
            self.assertEqual(store.read("fixture-a", first.file_id, first.revision), FIXTURES["blue"])

    def test_quota_reserves_pending_bytes_and_concurrent_limit(self):
        barrier = threading.Barrier(2)
        def reserve(op):
            with AttachmentStore(self.root, scope_limit=MAX_BYTES, total_limit=MAX_BYTES) as store:
                barrier.wait(timeout=5)
                try:
                    return store.reserve("fixture-a", op, "gold").state
                except FixtureError as exc:
                    return str(exc)
        with ThreadPoolExecutor(max_workers=2) as workers:
            results = list(workers.map(reserve, ["left", "right"]))
        self.assertEqual(sorted(results), ["pending", "quota"])
        with AttachmentStore(self.root, scope_limit=MAX_BYTES, total_limit=MAX_BYTES) as store:
            self.expect_error("quota", store.reserve, "fixture-b", "save", "blue")
            winner = "left" if results[0] == "pending" else "right"
            store.stage("fixture-a", winner)
            store.cancel("fixture-a", winner)
            self.expect_error("quota", store.reserve, "fixture-b", "save", "blue")
            self.assertEqual(store.purge_terminal(), 1)
            self.assertEqual(store.reserve("fixture-b", "save", "blue").state, "pending")

    def test_cancel_survives_restart_and_never_publishes(self):
        with AttachmentStore(self.root) as store:
            pending = store.reserve("fixture-a", "save", "blue")
            store.stage("fixture-a", "save")
            cancelled = store.cancel("fixture-a", "save")
            self.assertEqual(cancelled.state, "cancelled")
        with AttachmentStore(self.root) as store:
            self.assertEqual(store.finalize("fixture-a", "save"), cancelled)
            self.assertEqual(store.stage("fixture-a", "save"), cancelled)
            self.expect_error("unavailable", store.read, "fixture-a", pending.file_id)
            self.assertEqual(store.purge_terminal(), 1)
            self.assertEqual(store.reserve("fixture-a", "save", "blue"), cancelled)
            self.assertFalse((self.root / "objects" / pending.revision).exists())

    def test_delete_invalidates_exact_and_current_and_pending(self):
        with AttachmentStore(self.root) as store:
            first = self.save(store)
            replacement = store.reserve("fixture-a", "replace", "gold",
                                        file_id=first.file_id, expected_revision=first.revision)
            store.stage("fixture-a", "replace")
            self.expect_error("revision-conflict", store.delete, "fixture-a", first.file_id,
                              expected_revision=replacement.revision)
            store.delete("fixture-a", first.file_id, expected_revision=first.revision)
            self.expect_error("unavailable", store.read, "fixture-a", first.file_id)
            self.expect_error("unavailable", store.read, "fixture-a", first.file_id, first.revision)
            self.assertEqual(store.finalize("fixture-a", "replace").state, "deleted")
        with AttachmentStore(self.root) as store:
            store.delete("fixture-a", first.file_id, expected_revision=first.revision)
            self.assertEqual(store.purge_terminal(), 2)
            self.assertEqual(store.purge_terminal(), 0)
            self.assertEqual(list((self.root / "objects").iterdir()), [])
            self.assertEqual(store.reserve("fixture-a", "save", "blue").state, "deleted")
            self.expect_error("unavailable", store.read, "fixture-a", first.file_id)

    def test_missing_or_changed_bytes_are_never_returned(self):
        with AttachmentStore(self.root) as store:
            pending = store.reserve("fixture-a", "save", "blue")
            store.stage("fixture-a", "save")
            path = self.root / "objects" / pending.revision
            path.write_bytes(FIXTURES["gold"])
            self.expect_error("unavailable", store.finalize, "fixture-a", "save")
            self.expect_error("unavailable", store.read, "fixture-a", pending.file_id)
            self.assertEqual(store.receipt("fixture-a", "save"), pending)
            store.cancel("fixture-a", "save")
            store.purge_terminal()
            ready = self.save(store, op="another")
            path = self.root / "objects" / ready.revision
            path.write_bytes(b"x" * (MAX_BYTES + 1))
            self.expect_error("unavailable", store.read, "fixture-a", ready.file_id)
            path.unlink()
            self.expect_error("unavailable", store.read, "fixture-a", ready.file_id)

    def test_no_arbitrary_media_or_invalid_intent(self):
        with AttachmentStore(self.root) as store:
            self.expect_error("unsupported-fixture", store.reserve, "fixture-a", "save", b"raw")
            self.expect_error("unsupported-fixture", store.reserve, "fixture-a", "save", "user-file")
            self.expect_error("invalid-operation", store.reserve, "fixture-a", "", "blue")
            self.expect_error("unavailable", store.reserve, "live-account", "save", "blue")
            self.expect_error("invalid-revision", store.reserve, "fixture-a", "save", "blue",
                              file_id="unknown")
            self.assertEqual(list((self.root / "objects").iterdir()), [])


if __name__ == "__main__":
    unittest.main()
