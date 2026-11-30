"""Short-lived, paired read-only account access. Reuses the snapshot contract."""
import hmac
import json
import secrets
import time
from runtime.connector import snapshot, LIMITS, MAX_SNAPSHOT

class LiveAccount:
    def __init__(self, provider, get, close, *, lifetime=900):
        if provider not in LIMITS:
            raise ValueError("Invalid connector")
        self.provider = provider
        self.get = get
        self.close = close
        self.secret = secrets.token_urlsafe(32)
        self.deadline = time.monotonic() + lifetime
        self.remaining = 5
    def disconnect(self):
        close, self.close = self.close, None
        self.get = None
        self.secret = ""
        if close:
            close()
    def execute(self, value, secret):
        if not self.get or time.monotonic() >= self.deadline:
            self.disconnect()
            raise PermissionError("Connection expired")
        if not isinstance(secret, str) or not hmac.compare_digest(self.secret, secret):
            raise PermissionError("Pairing required")
        if value == {"action":"disconnect"}:
            self.disconnect()
            return {"disconnected":True}
        if not isinstance(value, dict) or set(value) != {"action","limit"} or value["action"] != "refresh":
            raise ValueError("Only refresh and disconnect are permitted")
        limit = value["limit"]
        if type(limit) is not int or not 1 <= limit <= LIMITS[self.provider]:
            raise ValueError("Invalid limit")
        if self.remaining <= 0:
            raise PermissionError("Refresh budget reached")
        self.remaining -= 1
        data = snapshot(self.provider,self.get,limit)
        if len(json.dumps(data,ensure_ascii=False).encode("utf-8")) > MAX_SNAPSHOT:
            raise ValueError("Snapshot exceeds limit")
        return data
