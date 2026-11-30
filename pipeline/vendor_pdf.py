"""Copy only the pinned PDF.js display/worker distribution into the generated site."""
import json
import shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
src=ROOT/"node_modules/pdfjs-dist"
dst=ROOT/"dist/vendor/pdfjs"
assert json.loads((src/"package.json").read_text())["version"]=="6.5.438", "Unexpected PDF.js version"
dst.mkdir(parents=True,exist_ok=True)
for name in ("pdf.mjs","pdf.worker.mjs"):
    shutil.copyfile(src/"build"/name,dst/name)
shutil.copyfile(src/"LICENSE",dst/"LICENSE")
for name in ("cmaps","standard_fonts","wasm"):
    if (src/name).is_dir():
        shutil.copytree(src/name,dst/name,dirs_exist_ok=True)
