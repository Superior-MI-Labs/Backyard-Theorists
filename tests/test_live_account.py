import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest
from runtime.gateway import Gateway, Handler
from runtime.live_account import LiveAccount

def get(path,params):
    if path.endswith("/messages"):
        return {"messages":[{"id":"m1","threadId":"t1"}]}
    return {"id":"m1","threadId":"t1","payload":{"headers":[{"name":"Subject","value":"Fixture private header"}]}}

class LiveAccountTests(unittest.TestCase):
    def test_pairing_budget_expiry_and_disconnect(self):
        calls=[]
        account=LiveAccount("gmail",get,lambda:calls.append("closed"))
        with self.assertRaises(PermissionError):
            account.execute({"action":"refresh","limit":1},"wrong")
        with self.assertRaises(ValueError):
            account.execute({"action":"send","limit":1},account.secret)
        self.assertEqual(account.remaining,5)
        for _ in range(5):
            result=account.execute({"action":"refresh","limit":1},account.secret)
            self.assertEqual(result["resources"][1]["label"],"Fixture private header")
            self.assertNotIn("m1",json.dumps(result))
        with self.assertRaises(PermissionError):
            account.execute({"action":"refresh","limit":1},account.secret)
        self.assertEqual(account.execute({"action":"disconnect"},account.secret),{"disconnected":True})
        self.assertEqual(calls,["closed"])
        account.disconnect()
        self.assertEqual(calls,["closed"])
        expired=LiveAccount("gmail",get,lambda:calls.append("expired"),lifetime=0)
        with self.assertRaises(PermissionError):
            expired.execute({"action":"refresh","limit":1},expired.secret)
        self.assertEqual(calls[-1],"expired")
    def test_http_pairing_and_origin_required(self):
        with tempfile.TemporaryDirectory() as folder:
            account=LiveAccount("gmail",get,lambda:None)
            server=Gateway(("127.0.0.1",0),Handler,account=account,directory=Path(folder))
            thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
            def request(secret,origin,action):
                c=http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=5)
                try:
                    c.request("POST","/api/nexus/account",json.dumps(action),{"Origin":origin,"X-Nexus-Request":"1","X-Nexus-Pairing":secret,"Content-Type":"application/json"})
                    r=c.getresponse();return r.status,json.loads(r.read())
                finally:c.close()
            try:
                action={"action":"refresh","limit":1}
                secret=account.secret
                self.assertEqual(request(secret,"https://wrong.example",action)[0],403)
                self.assertEqual(request("wrong",server.origin,action)[0],403)
                self.assertEqual(account.remaining,5)
                status,data=request(secret,server.origin,action)
                self.assertEqual(status,200)
                self.assertEqual(data["provider"],"gmail")
                self.assertNotIn(secret,json.dumps(data))
                self.assertEqual(request(secret,server.origin,{"action":"disconnect"})[0],200)
                self.assertEqual(request(secret,server.origin,action)[0],403)
            finally:
                server.shutdown();server.server_close();thread.join(timeout=5)
