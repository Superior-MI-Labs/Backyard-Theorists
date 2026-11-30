"""Optional loopback-only Nexus static server and hosted model transport.

No credentials in the browser. The operator sets exact model IDs and provider keys
in the process environment. Only public text investigations should use this service.
"""
import argparse
import json
import os
from pathlib import Path
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import threading
import urllib.request
import urllib.error
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1] / "dist"
PROVIDERS = {
    "groq": ("https://api.groq.com/openai/v1/chat/completions", "GROQ_API_KEY", "NEXUS_GROQ_MODEL"),
    "openrouter": ("https://openrouter.ai/api/v1/chat/completions", "OPENROUTER_API_KEY", "NEXUS_OPENROUTER_MODEL"),
}
TOOLS = {"nexus_search", "nexus_inspect", "nexus_connections", "nexus_compare", "nexus_discover", "nexus_retrieve", "nexus_propose_relationship", "nexus_propose_navigation", "nexus_finish"}
MAX_BODY = 128 * 1024
MAX_REPLY = 256 * 1024
MAX_CALLS = 48

class RequestError(ValueError):
    pass

def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")

def prepare(value, env):
    if not isinstance(value, dict) or set(value) != {"provider", "model", "messages", "tools"}:
        raise RequestError("Invalid request")
    provider, model = value["provider"], value["model"]
    if not isinstance(provider, str) or provider not in PROVIDERS:
        raise RequestError("Unknown provider")
    url, key_env, model_env = PROVIDERS[provider]
    key = env.get(key_env)
    if not key or not isinstance(model, str) or model != env.get(model_env) or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,159}", model):
        raise RequestError("Provider or model not configured")
    messages, tools = value["messages"], value["tools"]
    if not isinstance(messages, list) or not 2 <= len(messages) <= 26 or len(compact(messages)) > 60000:
        raise RequestError("Message budget")
    if not isinstance(tools, list) or not 1 <= len(tools) <= len(TOOLS):
        raise RequestError("Tool budget")
    names = set()
    for tool in tools:
        if not isinstance(tool, dict) or set(tool) != {"type", "function"} or tool["type"] != "function":
            raise RequestError("Only client functions supported")
        fn = tool["function"]
        if not isinstance(fn, dict) or set(fn) != {"name", "description", "parameters"} or fn["name"] not in TOOLS or fn["name"] in names or not isinstance(fn["parameters"], dict):
            raise RequestError("Invalid tool")
        names.add(fn["name"])
    if "nexus_finish" not in names:
        raise RequestError("Missing finish tool")
    if len(messages) % 2:
        raise RequestError("Incomplete tool exchange")
    for i, msg in enumerate(messages):
        if not isinstance(msg, dict):
            raise RequestError("Invalid message")
        if i < 2:
            role = "system" if i == 0 else "user"
            if set(msg) != {"role", "content"} or msg["role"] != role or not isinstance(msg["content"], str) or len(msg["content"]) > (2000 if i == 0 else 500):
                raise RequestError("Text-only public prompt required")
        elif i % 2 == 0:
            calls = msg.get("tool_calls")
            if set(msg) != {"role", "content", "tool_calls"} or msg["role"] != "assistant" or msg["content"] is not None or not isinstance(calls, list) or len(calls) != 1:
                raise RequestError("Invalid tool exchange")
            call = calls[0]
            if not isinstance(call, dict) or set(call) != {"id", "type", "function"} or call["type"] != "function" or call["id"] != "nexus-" + str(i // 2):
                raise RequestError("Invalid tool identity")
            fn = call["function"]
            if not isinstance(fn, dict) or set(fn) != {"name", "arguments"} or fn["name"] not in names or not isinstance(fn["arguments"], str) or len(fn["arguments"]) > 6000:
                raise RequestError("Invalid previous tool")
        else:
            if set(msg) != {"role", "tool_call_id", "content"} or msg["role"] != "tool" or msg["tool_call_id"] != "nexus-" + str(i // 2) or not isinstance(msg["content"], str):
                raise RequestError("Invalid tool result")
    # Construct the body, do not forward arbitrary API options or URLs.
    body = {"model": model, "messages": messages, "tools": tools, "tool_choice": "required",
            "stream": False, "parallel_tool_calls": False, "max_completion_tokens": 1200, "temperature": 0.1}
    if provider == "openrouter":
        body["provider"] = {"allow_fallbacks": False, "require_parameters": True, "data_collection": "deny"}
    return url, key, body, names

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def upstream(url, key, body):
    # No inherited proxy settings, no redirects and no response logging.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    req = urllib.request.Request(url, data=compact(body), headers={"Authorization": "Bearer " + key, "Content-Type": "application/json", "Accept": "application/json"}, method="POST")
    with opener.open(req, timeout=30) as resp:
        if resp.status != 200:
            raise RequestError("Provider unavailable")
        raw = resp.read(MAX_REPLY + 1)
    if len(raw) > MAX_REPLY:
        raise RequestError("Provider response limit")
    return json.loads(raw)

def complete(value, env, transport=upstream):
    url, key, body, names = prepare(value, env)
    data = transport(url, key, body)
    calls = data["choices"][0]["message"].get("tool_calls")
    if not isinstance(calls, list) or len(calls) != 1 or calls[0].get("type") != "function":
        raise RequestError("Expected one tool call")
    fn = calls[0]["function"]
    args = json.loads(fn["arguments"])
    if fn["name"] not in names or not isinstance(args, dict) or len(compact(args)) > 6000:
        raise RequestError("Invalid tool call")
    return {"name": fn["name"], "args": args}

class Gateway(ThreadingHTTPServer):
    daemon_threads = True
    def __init__(self, address, handler, *, env=None, transport=upstream, directory=ROOT, account=None):
        super().__init__(address, handler)
        self.env = os.environ if env is None else env
        self.transport = transport
        self.directory = Path(directory).resolve()
        self.origin = "http://127.0.0.1:" + str(self.server_port)
        self.account = account
        self.remaining = MAX_CALLS
        self.lock = threading.Lock()
        self.slot = threading.BoundedSemaphore(1)
    def handle_error(self, request, client_address):
        # A cancelled browser request may close before the provider responds.
        pass

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(args[2].directory), **kwargs)
    def log_message(self, *_):
        pass
    def setup(self):
        super().setup()
        self.connection.settimeout(35)
    def allowed_host(self):
        return self.headers.get("Host") == urlsplit(self.server.origin).netloc
    def send_json(self, status, value):
        raw = compact(value)
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)
    def do_GET(self):
        if not self.allowed_host():
            self.send_error(403)
            return
        path = urlsplit(self.path)
        if path.path.startswith("/api/"):
            self.send_error(404)
            return
        candidate = (self.server.directory / unquote(path.path).lstrip("/")).resolve()
        if not candidate.is_relative_to(self.server.directory):
            self.send_error(403)
            return
        if candidate.is_dir() and (not (candidate / "index.html").is_file() or not (candidate / "index.html").resolve().is_relative_to(self.server.directory)):
            self.send_error(404)
            return
        super().do_GET()
    def do_HEAD(self):
        self.send_error(405)
    def do_POST(self):
        if not self.allowed_host() or self.headers.get("Origin") != self.server.origin or self.headers.get("X-Nexus-Request") != "1":
            self.send_json(403, {"error": "Same-origin local request required"})
            return
        if self.path not in {"/api/nexus/chat","/api/nexus/account"} or self.headers.get("Content-Type") != "application/json" or self.headers.get("Transfer-Encoding"):
            self.send_json(400, {"error": "Invalid request"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BODY:
                raise RequestError("Request size")
            value = json.loads(self.rfile.read(length))
            if self.path == "/api/nexus/chat":
                prepare(value, self.server.env)
        except Exception:
            self.send_json(400, {"error": "Invalid or unconfigured inference request"})
            return
        if not self.server.slot.acquire(blocking=False):
            self.send_json(429, {"error": "One request at a time"})
            return
        try:
            if self.path == "/api/nexus/account":
                if self.server.account is None:
                    self.send_json(404, {"error":"No authorized account"})
                    return
                try:
                    result = self.server.account.execute(value,self.headers.get("X-Nexus-Pairing"))
                except PermissionError:
                    self.send_json(403, {"error":"Pairing invalid, expired or budget exhausted"})
                    return
                except Exception:
                    self.send_json(502, {"error":"Account operation unavailable"})
                    return
                self.send_json(200,result)
                return
            with self.server.lock:
                if self.server.remaining <= 0:
                    self.send_json(429, {"error": "Process request budget reached"})
                    return
                self.server.remaining -= 1
            try:
                result = complete(value, self.server.env, self.server.transport)
            except Exception:
                self.send_json(502, {"error": "Provider unavailable or invalid tool response"})
                return
            self.send_json(200, result)
        finally:
            self.server.slot.release()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--connector", choices=["gmail","drive"])
    parser.add_argument("--client", help="Desktop OAuth client outside repository")
    args = parser.parse_args()
    if bool(args.connector) != bool(args.client):
        parser.error("--connector and --client must be supplied together")
    if not ROOT.is_dir():
        parser.error("Build dist first")
    account = None
    if args.connector:
        # Running as a module keeps one import path for the connector implementation.
        from runtime.connector import authorize, local_path, bounded
        from runtime.live_account import LiveAccount
        try:
            creds, session, get = authorize(args.connector, local_path(args.client))
        except Exception:
            raise SystemExit("Connector authorization unavailable")
        try:
            profile = get("/gmail/v1/users/me/profile", {"fields":"emailAddress"}) if args.connector == "gmail" else get("/drive/v3/about", {"fields":"user(emailAddress)"}).get("user",{})
            address = profile.get("emailAddress")
            if not address:
                raise ValueError("Account identity unavailable")
            print("Selected account: " + bounded(address,254))
            if input("Type READ to authorize up to five metadata refreshes for this account: ") != "READ":
                session.close()
                return
            account = LiveAccount(args.connector,get,session.close)
            print("Private pairing code (expires in 15 minutes): " + account.secret)
            del creds
        except Exception:
            session.close()
            raise SystemExit("Connector authorization unavailable")
    try:
        with Gateway(("127.0.0.1", args.port), Handler,account=account) as server:
            print("Nexus companion: " + server.origin + " · 48 hosted requests per process")
            server.serve_forever()
    finally:
        if account:
            account.disconnect()

if __name__ == "__main__":
    main()
