"""Optional Linux-only offline OCR / speech helper. No browser service or remote model."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import resource
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
from runtime.connector import local_path

MAX_SOURCE=64*1024*1024
MAX_TEXT=128*1024
MAX_PACKAGE=512*1024
MEDIA={"wav":"wav","mp3":"mp3","mp4":"mov","mov":"mov","m4a":"mov","webm":"matroska","mkv":"matroska","ogg":"ogg","ogv":"ogg","flac":"flac"}
IMAGES={"png","jpg","jpeg","webp","bmp","tif","tiff"}
def read_bounded(path,limit):
    fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
    with os.fdopen(fd,"rb") as stream:
        if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
            raise ValueError("Expected regular file")
        raw=stream.read(limit+1)
    if len(raw)>limit:
        raise ValueError("Output exceeds limit")
    return raw

def bounded_text(raw):
    # Reject invalid encodings rather than hide decoding errors.
    text=raw.decode("utf-8")
    if len(raw)<=MAX_TEXT:
        return text,False
    return raw[:MAX_TEXT].decode("utf-8",errors="ignore"),True

def limits():
    resource.setrlimit(resource.RLIMIT_AS,(6*1024**3,6*1024**3))
    resource.setrlimit(resource.RLIMIT_CPU,(180,180))
    resource.setrlimit(resource.RLIMIT_FSIZE,(32*1024**2,32*1024**2))
    resource.setrlimit(resource.RLIMIT_NOFILE,(128,128))
    resource.setrlimit(resource.RLIMIT_CORE,(0,0))

def sandbox(work,command,*,model=None,whisper=None,timeout=60):
    # Fail closed if bubblewrap or user namespaces are unavailable. Only local trusted
    # installed tools and the isolated job directory are mounted; no home, network or credentials.
    bwrap=shutil.which("bwrap")
    if not bwrap:
        raise ValueError("bubblewrap is required")
    argv=[bwrap,"--unshare-all","--die-with-parent","--new-session","--proc","/proc","--dev","/dev","--tmpfs","/tmp","--ro-bind","/usr","/usr"]
    for path in ("/lib","/lib64","/bin","/etc/ld.so.cache","/etc/fonts"):
        if Path(path).exists():
            argv+=["--ro-bind",path,path]
    argv+=["--bind",str(work),"/work","--chdir","/work","--clearenv","--setenv","PATH","/usr/bin:/bin","--setenv","HOME","/tmp","--setenv","OMP_THREAD_LIMIT","2"]
    if model is not None:
        argv+=["--ro-bind",str(model),"/model.bin"]
    if whisper is not None:
        argv+=["--ro-bind",str(whisper),"/whisper-cli"]
    argv+=["--",*command]
    with subprocess.Popen(argv,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True,preexec_fn=limits) as proc:
        try:
            code=proc.wait(timeout=timeout)
        except (subprocess.TimeoutExpired,KeyboardInterrupt):
            os.killpg(proc.pid,signal.SIGKILL)
            proc.wait()
            raise ValueError("Offline extraction interrupted or timed out")
        if code!=0:
            raise ValueError("Offline tool failed; check installed tools and sandbox permissions")

def build_package(kind,source,work,*,language="eng",model=None,whisper=None,run=sandbox):
    ext=source.suffix.lower().lstrip(".")
    if kind not in {"ocr","speech"} or (kind=="ocr" and ext not in IMAGES|{"pdf"}) or (kind=="speech" and ext not in MEDIA):
        raise ValueError("Unsupported source format")
    raw=read_bounded(source,MAX_SOURCE)
    if not raw:
        raise ValueError("Empty source")
    if ext=="pdf" and (len(raw)>16*1024**2 or not raw.startswith(b"%PDF-")):
        raise ValueError("PDF must be valid-header and up to 16 MiB")
    copy=work/("source."+ext)
    copy.write_bytes(raw)
    digest=hashlib.sha256(raw).hexdigest()
    if kind=="ocr":
        if not re.fullmatch(r"[a-zA-Z0-9_]{2,20}(?:\+[a-zA-Z0-9_]{2,20}){0,2}",language):
            raise ValueError("Invalid installed OCR language")
        if ext=="pdf":
            run(work,["/usr/bin/pdftoppm","-f","1","-l","8","-scale-to","2400","-png","/work/"+copy.name,"/work/page"],timeout=90)
            pages=sorted((p for p in work.glob("page-*.png") if re.fullmatch(r"page-\d+\.png",p.name) and not p.is_symlink() and p.is_file()),key=lambda p:int(p.stem.split("-")[-1]))[:8]
            if not pages:
                raise ValueError("No pages rasterized")
        else:
            pages=[copy]
        data=[];partial=ext=="pdf";remaining=MAX_TEXT
        for i,page in enumerate(pages,1):
            if remaining<=0:
                partial=True;break
            (work/"ocr.txt").unlink(missing_ok=True)
            run(work,["/usr/bin/tesseract","/work/"+page.name,"/work/ocr","-l",language],timeout=45)
            result=read_bounded(work/"ocr.txt",1024*1024)
            result.decode("utf-8",errors="strict")
            text=result[:remaining].decode("utf-8",errors="ignore")
            if len(result)>remaining:
                partial=True
            remaining-=len(result[:remaining])
            data.append({"page":i,"text":text})
        engine="tesseract"
    elif kind=="speech":
        if model is None or whisper is None:
            raise ValueError("Supply an installed whisper.cpp executable and local model file")
        run(work,["/usr/bin/ffmpeg","-nostdin","-hide_banner","-loglevel","error","-protocol_whitelist","file,pipe","-threads","2","-f",MEDIA[ext],"-i","/work/"+copy.name,"-map","0:a:0","-vn","-sn","-dn","-t","120","-ar","16000","-ac","1","-c:a","pcm_s16le","-y","/work/audio.wav"],timeout=60)
        run(work,["/whisper-cli","-m","/model.bin","-f","/work/audio.wav","-ng","-t","2","-l","auto","-osrt","-of","/work/transcript"],model=model,whisper=whisper,timeout=240)
        data,cut=bounded_text(read_bounded(work/"transcript.srt",1024*1024))
        if cut:
            # Remove incomplete final cue.
            data=data.rsplit("\n\n",1)[0] if "\n\n" in data else ""
        if not data.strip():
            raise ValueError("No transcript returned")
        engine="whisper.cpp";partial=True
    else:
        raise ValueError("Unknown extraction kind")
    result={"format":"nexus-derived-content-v1","kind":kind,"engine":engine,"source":{"sha256":digest,"bytes":len(raw)},"partial":partial,"data":data}
    encoded=json.dumps(result,ensure_ascii=False).encode("utf-8")
    if len(encoded)>MAX_PACKAGE:
        raise ValueError("Derived package exceeds limit")
    return encoded

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind",choices=["ocr","speech"])
    parser.add_argument("--input",required=True)
    parser.add_argument("--output",required=True)
    parser.add_argument("--language",default="eng")
    parser.add_argument("--model")
    parser.add_argument("--whisper")
    args=parser.parse_args()
    source,output=local_path(args.input),local_path(args.output)
    if not source.is_file() or source.stat().st_size>MAX_SOURCE or output.exists() or output.suffix!=".json":
        raise ValueError("Choose a regular source and new JSON output outside the checkout")
    model=Path(args.model).expanduser().resolve() if args.model else None
    whisper=Path(args.whisper).expanduser().resolve() if args.whisper else None
    if args.kind=="speech" and (not model or not model.is_file() or model.stat().st_size>3*1024**3 or not whisper or not whisper.is_file() or not os.access(whisper,os.X_OK)):
        raise ValueError("Choose a trusted executable and local model up to 3 GiB")
    print("Selected source: "+repr(str(source)))
    print("OCR: first eight PDF pages; speech: first 120 seconds. Output is unreviewed.")
    if input("Type PROCESS to run the selected offline tools: ")!="PROCESS":
        return
    with tempfile.TemporaryDirectory(prefix="nexus-media-") as folder:
        result=build_package(args.kind,source,Path(folder),language=args.language,model=model,whisper=whisper)
    print("Prepared "+str(len(result))+" bytes of derived content.")
    if input("Type SAVE to write the private package: ")!="SAVE":
        return
    fd=os.open(output,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
    with os.fdopen(fd,"wb") as stream:
        stream.write(result)
    print("Select the original file in Nexus and attach the derived package.")
if __name__=="__main__":
    try:
        main()
    except Exception as exc:
        print("Offline extraction stopped: "+type(exc).__name__+". Check source, dependencies, local sandbox and limits.",file=sys.stderr)
        sys.exit(1)
