import json
import unittest
from runtime.connector import snapshot, identifier, resource, local_path, ROOT
class ConnectorTests(unittest.TestCase):
    def test_mail_metadata_is_bounded_and_thread_scoped(self):
        calls = []
        def get(path, params):
            calls.append((path, params))
            if path.endswith("/messages"):
                return {"messages":[{"id":"m1","threadId":"t1"},{"id":"m2","threadId":"t1"}],"nextPageToken":"private-token"}
            return {"id":path.split("/")[-1],"threadId":"t1","snippet":"SECRET_BODY","payload":{"headers":[{"name":"Subject","value":"Fixture subject"},{"name":"From","value":"Fixture sender"},{"name":"X-Private","value":"PRIVATE_EXTRA"}],"body":{"data":"SECRET_BODY"}}}
        s = snapshot("gmail", get, 2)
        self.assertEqual([r["kind"] for r in s["resources"]], ["thread","message","message"])
        self.assertEqual(s["resources"][1]["parent"], 0)
        self.assertEqual(s["resources"][2]["parent"], 0)
        self.assertTrue(s["partial"])
        self.assertEqual(len(calls), 3)
        self.assertNotIn("q", calls[0][1])
        self.assertTrue(all(p["format"]=="metadata" for _,p in calls[1:]))
        self.assertTrue(all(p["metadataHeaders"]==["Subject","From","To","Date"] for _,p in calls[1:]))
        serialized = json.dumps(s)
        for forbidden in ("SECRET_BODY","PRIVATE_EXTRA","private-token",'"m1"','"t1"'):
            self.assertNotIn(forbidden, serialized)
    def test_drive_containment_and_incomplete_list(self):
        def get(path, params):
            self.assertEqual(path, "/drive/v3/files")
            self.assertNotIn("webViewLink", params["fields"])
            return {"files":[{"id":"f2","name":"Fixture doc","parents":["f1"],"mimeType":"text/plain"},{"id":"f1","name":"Fixture folder","mimeType":"application/vnd.google-apps.folder"},{"id":"f3","name":"Other","parents":["outside"]}],"incompleteSearch":True}
        s = snapshot("drive", get, 3)
        self.assertTrue(s["partial"])
        doc = next(r for r in s["resources"] if r["label"]=="Fixture doc")
        self.assertEqual(s["resources"][doc["parent"]]["kind"], "folder")
        self.assertIsNone(next(r for r in s["resources"] if r["label"]=="Other")["parent"])
        self.assertNotIn('"f1"', json.dumps(s))
    def test_reject_bad_id_scope_cycle_and_path(self):
        with self.assertRaises(ValueError): identifier("../other")
        with self.assertRaises(ValueError): snapshot("gmail", lambda *_: {}, 21)
        with self.assertRaises(ValueError): snapshot("unknown", lambda *_: {})
        with self.assertRaises(ValueError): local_path(ROOT/"private.json")
        with self.assertRaises(ValueError):
            snapshot("drive", lambda *_: {"files":[{"id":"f1","parents":["f2"]},{"id":"f2","parents":["f1"]}]})
        def mismatched(path, params):
            return {"messages":[{"id":"m1","threadId":"t1"}]} if path.endswith("/messages") else {"id":"m2","threadId":"t1"}
        with self.assertRaises(ValueError): snapshot("gmail", mismatched)
        self.assertLessEqual(len(resource("message","😀"*200)["label"].encode("utf-16-le"))//2,180)
