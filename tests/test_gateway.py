import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest

from runtime.gateway import Gateway, Handler, RequestError, prepare, complete, MAX_BODY

ENV = {"GROQ_API_KEY": "fixture-secret", "NEXUS_GROQ_MODEL": "fixture-model",
       "OPENROUTER_API_KEY": "router-secret", "NEXUS_OPENROUTER_MODEL": "fixture/model"}
def fixture(provider="groq"):
    return {"provider": provider, "model": ENV["NEXUS_GROQ_MODEL" if provider == "groq" else "NEXUS_OPENROUTER_MODEL"],
            "messages": [{"role":"system","content":"Public research only"},{"role":"user","content":"Public question"}],
            "tools": [{"type":"function","function":{"name":"nexus_finish","description":"Finish","parameters":{"type":"object"}}}]}
def fake_reply(url, key, body):
    return {"choices":[{"message":{"tool_calls":[{"type":"function","function":{"name":"nexus_finish","arguments":"{\"finding\":\"Fixture\",\"citations\":[]}"}}]}}]}

class GatewayTests(unittest.TestCase):
    def test_fixed_providers_and_constructed_payload(self):
        for provider in ("groq", "openrouter"):
            url, key, body, names = prepare(fixture(provider), ENV)
            self.assertTrue(url.startswith("https://"))
            self.assertEqual(names, {"nexus_finish"})
            self.assertFalse(body["stream"])
            self.assertFalse(body["parallel_tool_calls"])
            self.assertEqual(body["max_completion_tokens"],1200)
            self.assertNotIn("api_key",body)
            self.assertEqual(complete(fixture(provider),ENV,fake_reply)["name"],"nexus_finish")
        self.assertEqual(prepare(fixture("openrouter"),ENV)[2]["provider"]["data_collection"],"deny")

    def test_refuses_arbitrary_endpoints_models_and_nontext_content(self):
        bad = [
            {**fixture(),"provider":"https://example.org"},
            {**fixture(),"model":"other-model"},
            {**fixture(),"url":"https://example.org"},
            {**fixture(),"messages":[{"role":"system","content":"Public"},{"role":"user","content":"Question","images":["private"]}]},
            {**fixture(),"tools":[{"type":"server_tool","name":"web"}]},
            {**fixture(),"messages":fixture()["messages"]+[{"role":"tool","content":"unpaired"}]},
            {**fixture(),"tools":[{"type":"function","function":{"name":"unknown","description":"x","parameters":{}}}]}
        ]
        for body in bad:
            with self.assertRaises((RequestError,TypeError,KeyError)):
                prepare(body, ENV)
        with self.assertRaises(RequestError):
            prepare(fixture(), {})
        with self.assertRaises(RequestError):
            complete(fixture(), ENV, lambda *_: {"choices":[{"message":{"tool_calls":[{"type":"function","function":{"name":"nexus_delete","arguments":"{}"}}]}}]})

    def test_actual_loopback_http_boundary(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)/"site"
            root.mkdir()
            (root/"index.html").write_text("Fixture",encoding="utf-8")
            outside=Path(folder)/"outside.txt"
            outside.write_text("NOT SERVED",encoding="utf-8")
            (root/"outside.txt").symlink_to(outside)
            calls=[]
            def transport(url,key,body):
                calls.append((url,key,body))
                return fake_reply(url,key,body)
            server=Gateway(("127.0.0.1",0),Handler,env=ENV,transport=transport,directory=root)
            thread=threading.Thread(target=server.serve_forever,daemon=True)
            thread.start()
            def request(method,path,headers=None,body=None):
                connection=http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=5)
                try:
                    connection.request(method,path,body=body,headers=headers or {})
                    response=connection.getresponse()
                    return response.status,response.read()
                finally:
                    connection.close()
            try:
                self.assertEqual(request("GET","/"),(200,b"Fixture"))
                self.assertEqual(request("GET","/outside.txt")[0],403)
                self.assertEqual(request("GET","/",{"Host":"malicious.example"})[0],403)
                good={"Origin":server.origin,"X-Nexus-Request":"1","Content-Type":"application/json"}
                raw=json.dumps(fixture())
                self.assertEqual(request("POST","/api/nexus/chat",{**good,"Origin":"https://malicious.example"},raw)[0],403)
                self.assertEqual(request("POST","/api/nexus/chat",{"Content-Type":"application/json"},raw)[0],403)
                self.assertEqual(request("POST","/api/nexus/chat",good,json.dumps({**fixture(),"model":"wrong"}))[0],400)
                self.assertEqual(request("POST","/api/nexus/chat",good," "*(MAX_BODY+1))[0],400)
                self.assertEqual(len(calls),0)
                status,body=request("POST","/api/nexus/chat",good,raw)
                self.assertEqual(status,200)
                self.assertNotIn(b"fixture-secret",body)
                self.assertEqual(json.loads(body)["name"],"nexus_finish")
                self.assertEqual(len(calls),1)
                server.remaining=0
                self.assertEqual(request("POST","/api/nexus/chat",good,raw)[0],429)
                self.assertEqual(len(calls),1)
            finally:
                server.shutdown()
                server.server_close()
                thread.join(timeout=5)
