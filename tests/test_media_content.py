import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from runtime.media_content import build_package,read_bounded

class MediaContentTests(unittest.TestCase):
    def test_ocr_source_digest_pages_and_no_shell(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            source=root/"scan.pdf"
            source.write_bytes(b"%PDF-fixture")
            work=root/"job";work.mkdir()
            calls=[]
            def run(work,args,**kwargs):
                calls.append(args)
                if args[0].endswith("pdftoppm"):
                    (work/"page-1.png").write_bytes(b"fixture")
                    (work/"page-2.png").write_bytes(b"fixture")
                else:
                    (work/"ocr.txt").write_text("OCR fixture",encoding="utf-8")
            p=json.loads(build_package("ocr",source,work,run=run))
            self.assertEqual(p["source"],{"sha256":hashlib.sha256(source.read_bytes()).hexdigest(),"bytes":source.stat().st_size})
            self.assertEqual(p["data"],[{"page":1,"text":"OCR fixture"},{"page":2,"text":"OCR fixture"}])
            self.assertTrue(p["partial"])
            self.assertEqual(calls[0][:7],["/usr/bin/pdftoppm","-f","1","-l","8","-scale-to","2400"])
            self.assertEqual(len(calls),3)
    def test_speech_bounded_conversion_and_local_model(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            source=root/"voice.wav";source.write_bytes(b"fixture")
            work=root/"job";work.mkdir()
            calls=[]
            def run(work,args,**kwargs):
                calls.append((args,kwargs))
                if args[0]=="/whisper-cli":
                    (work/"transcript.srt").write_text("1\n00:00:00,000 --> 00:00:01,000\nFixture words\n",encoding="utf-8")
                else:
                    (work/"audio.wav").write_bytes(b"fixture")
            p=json.loads(build_package("speech",source,work,model=root/"model.bin",whisper=root/"whisper-cli",run=run))
            self.assertEqual(p["engine"],"whisper.cpp")
            self.assertIn("Fixture words",p["data"])
            self.assertTrue(p["partial"])
            self.assertEqual(calls[0][0][calls[0][0].index("-t")+1],"120")
            self.assertIn("-protocol_whitelist",calls[0][0])
            self.assertIn("/model.bin",calls[1][0])
            self.assertEqual(calls[1][1]["model"],root/"model.bin")
    def test_reject_unsupported_sources_and_symlink_outputs(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            source=root/"bad.html";source.write_text("fixture")
            with self.assertRaises(ValueError):
                build_package("ocr",source,root,run=lambda *_a,**_k:self.fail("must not run"))
            target=root/"link";target.symlink_to(source)
            with self.assertRaises(OSError): read_bounded(target,100)
            with self.assertRaises(ValueError): read_bounded(source,1)
