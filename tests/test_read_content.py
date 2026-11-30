import base64
import json
import unittest
from runtime.read_content import read_resource,extract_message,LIMIT

def part(text,**extra):
    return {"mimeType":"text/plain","body":{"data":base64.urlsafe_b64encode(text.encode()).decode().rstrip("=")},**extra}
class ContentTests(unittest.TestCase):
    def test_selected_message_inline_plain_text_only(self):
        message={"id":"m1","payload":{"mimeType":"multipart/mixed","headers":[{"name":"Subject","value":"Fixture subject"}],"parts":[part("Visible body"),part("SECRET_ATTACHMENT",filename="private.txt"),{"mimeType":"text/html","body":{"data":"SECRET_HTML"}},{"mimeType":"message/rfc822","parts":[part("SECRET_NESTED")]}]}}
        calls=[]
        def get(path,params,limit):
            calls.append((path,params,limit))
            return json.dumps(message).encode()
        out=read_resource("gmail","m1",get).decode()
        self.assertIn("Visible body",out)
        self.assertIn("Fixture subject",out)
        self.assertNotIn("SECRET_",out)
        self.assertEqual(len(calls),1)
        self.assertEqual(calls[0][:2],("/gmail/v1/users/me/messages/m1",{"format":"full"}))
        with self.assertRaises(ValueError): extract_message(message,"wrong")
        with self.assertRaises(ValueError): read_resource("gmail","../bad",get)
        with self.assertRaises(ValueError): extract_message({"id":"m1","payload":{"mimeType":"text/html"}},"m1")
    def test_drive_export_and_download_gate(self):
        calls=[]
        def get(path,params,limit):
            calls.append((path,params,limit))
            if "fields" in params:
                return json.dumps({"id":"f1","name":"Fixture","mimeType":"application/vnd.google-apps.document","capabilities":{"canDownload":True}}).encode()
            self.assertEqual(path,"/drive/v3/files/f1/export")
            self.assertEqual(params,{"mimeType":"text/plain"})
            return b"Document body"
        self.assertIn(b"Document body",read_resource("drive","f1",get))
        self.assertEqual(len(calls),2)
        with self.assertRaises(ValueError):
            read_resource("drive","f1",lambda *_:json.dumps({"id":"f1","capabilities":{"canDownload":False}}).encode())
        def oversized(path,params,limit):
            return json.dumps({"id":"f1","mimeType":"text/plain","capabilities":{"canDownload":True}}).encode() if "fields" in params else b"x"*(LIMIT+1)
        with self.assertRaises(ValueError): read_resource("drive","f1",oversized)
