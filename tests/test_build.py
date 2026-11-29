import json, tempfile, unittest
from pathlib import Path
from pipeline.build import catalog, validate
def record(id, version, prior=None, definition="old"):
    return dict(id=id,work_id="test",version=version,supersedes=prior,title="Example",authors=[dict(id="a",name="A")],category="Science",summary="Fixture",published="2026-01-01",license="All rights reserved",concepts=[dict(id="field",key="physics:field",term="Field",definition=definition,source="p. 1")],claims=[],relations=[],assets=[])
class CatalogTests(unittest.TestCase):
    def test_revision_and_incremental(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)/"pub"; cache=Path(tmp)/"cache.json"
            def write(r):
                p=root/r["id"]; p.mkdir(parents=True,exist_ok=True); (p/"record.json").write_text(json.dumps(r))
            a=record("test-v1","1"); b=record("test-v2","2","test-v1","new")
            write(a); self.assertEqual(catalog(root,cache)["current"],["test-v1"])
            write(b); d=catalog(root,cache)
            self.assertEqual(d["current"],["test-v2"])
            self.assertEqual(d["postings"]["physics:field"],["test-v1","test-v2"])
            self.assertEqual(d["records"]["test-v1"]["concepts"][0]["definition"],"old")
            self.assertEqual(d["records"]["test-v2"]["concepts"][0]["definition"],"new")
            self.assertEqual(d,catalog(root,cache))
    def test_dangling_and_fork(self):
        a=record("test-v1","1"); b=record("test-v2","2","test-v1")
        with self.assertRaises(ValueError): validate({b["id"]:b})
        c=record("test-v3","3","test-v1")
        with self.assertRaises(ValueError): validate({r["id"]:r for r in [a,b,c]})
    def test_invalid_asset(self):
        a=record("test-v1","1"); a["assets"]=[dict(file="../secret.txt",label="bad",rights="none")]
        with self.assertRaises(ValueError): validate({a["id"]:a})
    def test_relations(self):
        a=record("test-v1","1"); a["relations"]=[{"from":"test-v1#field","target":"missing","type":"related","source":"p. 1","attribution":"A","status":"proposed"}]
        with self.assertRaises(ValueError): validate({a["id"]:a})
