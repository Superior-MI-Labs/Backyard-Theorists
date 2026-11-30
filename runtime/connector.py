"""Local read-only Google metadata connector prototype. No service, background jobs or token persistence."""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import re
import sys
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
SCOPES = {
    "gmail": "https://www.googleapis.com/auth/gmail.metadata",
    "drive": "https://www.googleapis.com/auth/drive.metadata.readonly",
}
BASE = "https://www.googleapis.com"
LIMITS = {"gmail": 20, "drive": 60}
MAX_RESPONSE = 1024 * 1024
MAX_SNAPSHOT = 256 * 1024
def bounded(value, limit=500):
    clean = "".join(c if c >= " " and c != "\x7f" else " " for c in str(value or ""))
    return clean.encode("utf-16-le", errors="replace")[:limit * 2].decode("utf-16-le", errors="ignore")
def identifier(value):
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,200}", value):
        raise ValueError("Invalid provider identifier")
    return value
def resource(kind, label, parent=None, description=""):
    return {"kind": kind, "label": bounded(label, 180) or "(Untitled)", "parent": parent,
            "description": bounded(description, 1000)}
def snapshot(provider, get, limit=None):
    """get is a fixed-authority read transport; output omits remote IDs, account IDs and credentials."""
    if provider not in SCOPES:
        raise ValueError("Unknown provider")
    limit = LIMITS[provider] if limit is None else limit
    if type(limit) is not int or not 1 <= limit <= LIMITS[provider]:
        raise ValueError("Limit outside allowed range")
    nodes = []
    partial = False
    if provider == "gmail":
        data = get("/gmail/v1/users/me/messages", {"maxResults": limit, "includeSpamTrash": "false",
                                                  "fields": "messages(id,threadId),nextPageToken"})
        messages = data.get("messages", [])
        partial = bool(data.get("nextPageToken")) or len(messages) > limit
        threads = {}
        seen = set()
        for row in messages[:limit]:
            mid = identifier(row.get("id"))
            if mid in seen:
                continue
            seen.add(mid)
            msg = get("/gmail/v1/users/me/messages/" + quote(mid, safe=""),
                      {"format": "metadata", "metadataHeaders": ["Subject", "From", "To", "Date"],
                       "fields": "id,threadId,payload(headers),internalDate"})
            if msg.get("id") != mid or msg.get("threadId") != row.get("threadId"):
                raise ValueError("Message identity mismatch")
            thread = identifier(msg.get("threadId"))
            headers = {}
            for h in msg.get("payload", {}).get("headers", [])[:40]:
                name = str(h.get("name", "")).lower()
                if name in {"subject", "from", "to", "date"} and name not in headers:
                    headers[name] = bounded(h.get("value"), 220)
            subject = headers.get("subject") or "(No subject)"
            if thread not in threads:
                threads[thread] = len(nodes)
                nodes.append(resource("thread", subject, description="Provider-reported Gmail thread; selected messages only"))
            nodes.append(resource("message", subject, threads[thread],
                                  " | ".join(k.title() + ": " + headers[k] for k in ("from", "to", "date") if k in headers)))
    else:
        data = get("/drive/v3/files", {"pageSize": limit, "q": "trashed = false",
                   "fields": "nextPageToken,incompleteSearch,files(id,name,mimeType,parents,modifiedTime,size)"})
        files = data.get("files", [])
        partial = bool(data.get("nextPageToken") or data.get("incompleteSearch")) or len(files) > limit
        remaining = {}
        for f in files[:limit]:
            fid = identifier(f.get("id"))
            if fid in remaining:
                raise ValueError("Duplicate file identity")
            remaining[fid] = f
        placed = {}
        while remaining:
            progress = False
            for fid, f in list(remaining.items()):
                parents = f.get("parents") or []
                parent = identifier(parents[0]) if parents else None
                if parent in remaining:
                    continue
                parent_index = placed.get(parent)
                if parent_index is not None and nodes[parent_index]["kind"] != "folder":
                    parent_index = None
                folder = f.get("mimeType") == "application/vnd.google-apps.folder"
                placed[fid] = len(nodes)
                nodes.append(resource("folder" if folder else "cloud-file", f.get("name"), parent_index,
                                      " | ".join(bounded(f.get(k), 160) for k in ("mimeType", "modifiedTime", "size") if f.get(k))))
                del remaining[fid]
                progress = True
            if not progress:
                raise ValueError("Cyclic Drive containment")
    return {"format": "nexus-private-metadata-v1", "provider": provider,
            "retrieved": dt.datetime.now(dt.timezone.utc).isoformat(), "partial": partial, "resources": nodes}

def local_path(value):
    p = Path(value).expanduser().resolve()
    if p == ROOT or ROOT in p.parents:
        raise ValueError("Keep credentials and private snapshots outside the repository")
    return p

def transport(token, provider):
    import requests
    session = requests.Session()
    session.trust_env = False
    def get(path, params):
        allowed = (path == "/gmail/v1/users/me/profile" or path == "/gmail/v1/users/me/messages" or
                   re.fullmatch(r"/gmail/v1/users/me/messages/[A-Za-z0-9_-]{1,200}", path)) if provider == "gmail" else path in {"/drive/v3/about", "/drive/v3/files"}
        if not allowed:
            raise ValueError("Read operation not permitted")
        with session.get(BASE + path, params=params, headers={"Authorization": "Bearer " + token},
                         allow_redirects=False, stream=True, timeout=(5, 15)) as response:
            if response.status_code != 200:
                raise ValueError("Provider HTTP " + str(response.status_code))
            chunks = bytearray()
            for chunk in response.iter_content(16384):
                chunks.extend(chunk)
                if len(chunks) > MAX_RESPONSE:
                    raise ValueError("Provider response exceeds limit")
            result = json.loads(chunks)
            if not isinstance(result, dict):
                raise ValueError("Unexpected provider response")
            return result
    return session, get

def authorize(provider, client, *, content=False):
    config = json.loads(client.read_text())
    installed = config.get("installed", {})
    if installed.get("auth_uri") != "https://accounts.google.com/o/oauth2/auth" and installed.get("auth_uri") != "https://accounts.google.com/o/oauth2/v2/auth":
        raise ValueError("Expected Google Desktop OAuth client")
    if installed.get("token_uri") != "https://oauth2.googleapis.com/token":
        raise ValueError("Unexpected OAuth token endpoint")
    from google_auth_oauthlib.flow import InstalledAppFlow
    scope = ("https://www.googleapis.com/auth/gmail.readonly" if provider=="gmail" else "https://www.googleapis.com/auth/drive.readonly") if content else SCOPES[provider]
    flow = InstalledAppFlow.from_client_config({"installed": installed}, scopes=[scope], autogenerate_code_verifier=True)
    creds = flow.run_local_server(host="127.0.0.1", port=0, open_browser=True,
                                  timeout_seconds=120, access_type="online", prompt="select_account")
    if set(creds.granted_scopes or creds.scopes or []) != {scope}:
        raise ValueError("Unexpected OAuth scope grant")
    session, get = transport(creds.token, provider)
    return creds, session, get

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider", choices=SCOPES)
    parser.add_argument("--client", required=True, help="Local Google Desktop OAuth client JSON outside repository")
    parser.add_argument("--output", required=True, help="New private JSON file outside repository")
    parser.add_argument("--limit", type=int)
    args = parser.parse_args()
    if args.limit is not None and not 1 <= args.limit <= LIMITS[args.provider]:
        raise ValueError("Limit outside allowed range")
    client, output = local_path(args.client), local_path(args.output)
    if output.exists():
        raise ValueError("Output must be a new file")
    creds, session, get = authorize(args.provider, client)
    try:
        if args.provider == "gmail":
            account = get("/gmail/v1/users/me/profile", {"fields": "emailAddress"}).get("emailAddress")
        else:
            account = get("/drive/v3/about", {"fields": "user(emailAddress)"}).get("user", {}).get("emailAddress")
        if not account:
            raise ValueError("Account identity unavailable")
        print("Selected account: " + bounded(account, 254))
        print("Read limited metadata only; no message bodies, attachments, file contents or account writes.")
        if input("Type READ to authorize retrieval for this account: ") != "READ":
            return
        data = snapshot(args.provider, get, args.limit)
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        if len(raw) > MAX_SNAPSHOT:
            raise ValueError("Snapshot exceeds size limit")
        print(f"Prepared {len(data['resources'])} metadata resources; partial={data['partial']}.")
        if input("Type SAVE to write a private snapshot: ") != "SAVE":
            return
        fd = os.open(output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "wb") as stream:
            stream.write(raw)
        print("Private snapshot saved. Import it from a loopback-hosted Nexus instance.")
    finally:
        session.close()
        del creds
if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        # Never print provider responses, token exchange errors or stack traces to logs.
        print("Connector stopped: " + type(exc).__name__ + ". Check configuration, consent and API availability.", file=sys.stderr)
        sys.exit(1)
