"""Build the public site from approved version records. Standard library only."""
import datetime, hashlib, json, re, shutil
from pathlib import Path
from collections import defaultdict

ROOT = Path(__file__).resolve().parents[1]
ID = re.compile(r"[a-z0-9][a-z0-9-]*\Z")
KEY = re.compile(r"[a-z0-9][a-z0-9:-]*\Z")
EXT = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".txt", ".md", ".csv"}
CATEGORIES = {"Science","Mathematics","Philosophy","Engineering","Technology","Movies & TV","Games","Fiction & Lore","Society","Other"}
TYPES = {"supports","contradicts","extends","references","potential-equivalence","depends-on","related"}
def require(ok, msg):
    if not ok: raise ValueError(msg)
def identifier(x):
    return isinstance(x,str) and bool(ID.fullmatch(x))
def fields(obj, names):
    require(isinstance(obj,dict) and set(obj)==set(names.split()), "Unexpected or missing fields")
def strings(obj, names):
    for k in names.split():
        require(isinstance(obj[k],str) and bool(obj[k].strip()), "Empty or invalid "+k)
def validate(records):
    tips = set(records)
    endpoints = set(records)
    work_versions = set()
    for rid,r in records.items():
        fields(r,"id work_id version supersedes title authors category summary published license concepts claims relations assets")
        require(rid==r["id"] and identifier(rid) and identifier(r["work_id"]), "Invalid identity")
        strings(r,"version title summary published license")
        datetime.date.fromisoformat(r["published"])
        require(r["category"] in CATEGORIES,"Invalid category")
        require((r["work_id"],r["version"]) not in work_versions,"Duplicate version label")
        work_versions.add((r["work_id"],r["version"]))
        for key in ("authors","concepts","claims","relations","assets"):
            require(isinstance(r[key],list),"Expected list: "+key)
        require(bool(r["authors"]),"Author required")
        for a in r["authors"]:
            fields(a,"id name"); strings(a,"name"); require(identifier(a["id"]),"Bad author ID")
        prior=r["supersedes"]
        if prior is not None:
            require(isinstance(prior,str) and prior in tips and prior in records and prior!=rid,"Missing predecessor or competing revisions")
            require(records[prior]["work_id"]==r["work_id"],"Cross-work revision")
            require(records[prior]["published"]<=r["published"],"Revision date precedes parent")
            tips.remove(prior)
        for group,names in (("concepts","id key term definition source"),("claims","id text source kind")):
            for n in r[group]:
                fields(n,names); strings(n,names)
                endpoint=rid+"#"+n["id"]
                require(identifier(n["id"]) and endpoint not in endpoints,"Duplicate/invalid local node")
                endpoints.add(endpoint)
                if group=="concepts": require(bool(KEY.fullmatch(n["key"])),"Invalid concept key")
                else: require(n["kind"] in {"hypothesis","observation","interpretation","mathematical","fictional","other"},"Invalid claim kind")
        for a in r["assets"]:
            fields(a,"file label rights"); strings(a,"file label rights")
            require(re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]*",a["file"]) and Path(a["file"]).suffix.lower() in EXT,"Unsafe asset")
    work_tips={}
    for rid in tips:
        w=records[rid]["work_id"]; require(w not in work_tips,"Multiple current versions"); work_tips[w]=rid
    visited=set()
    for tip in tips:
        cur=tip
        while cur is not None:
            require(cur not in visited,"Revision cycle")
            visited.add(cur); cur=records[cur]["supersedes"]
    require(visited==set(records),"Revision cycle or disconnected lineage")
    for rid,r in records.items():
        for e in r["relations"]:
            fields(e,"from target type source attribution status"); strings(e,"from target type source attribution status")
            require(e["from"].split("#")[0]==rid and e["from"] in endpoints and e["target"] in endpoints,"Unresolved relation")
            require(e["type"] in TYPES and e["status"] in {"proposed","reviewed","disputed"},"Invalid relation")
    return sorted(tips)
def catalog(root, cache_file):
    old={}
    if cache_file.exists():
        try: old=json.loads(cache_file.read_text())
        except (ValueError,OSError): pass
    if not isinstance(old,dict): old={}
    records={}; new={}; postings=defaultdict(set)
    for p in sorted(root.glob("*/record.json")):
        require(not p.is_symlink() and not p.parent.is_symlink(),"Symlink record")
        raw=p.read_bytes(); digest=hashlib.sha256(raw).hexdigest(); rid=p.parent.name
        cached=old.get(rid,{})
        r=cached["record"] if isinstance(cached,dict) and cached.get("digest")==digest and "record" in cached else json.loads(raw)
        records[rid]=r; new[rid]={"digest":digest,"record":r}
    tips=validate(records)
    for rid,r in records.items():
        for n in r["concepts"]: postings[n["key"]].add(rid)
    cache_file.parent.mkdir(parents=True,exist_ok=True)
    cache_file.write_text(json.dumps(new,sort_keys=True))
    return {"records":records,"current":tips,"postings":{k:sorted(v) for k,v in sorted(postings.items())}}
def build():
    data=catalog(ROOT/"knowledge/publications",ROOT/".cache/catalog.json")
    out=ROOT/"dist"
    if out.exists(): shutil.rmtree(out)
    shutil.copytree(ROOT/"site",out)
    for rid,r in data["records"].items():
        for a in r["assets"]:
            src=ROOT/"knowledge/publications"/rid/"assets"/a["file"]
            require(not src.is_symlink() and not src.parent.is_symlink() and src.is_file(),"Missing or unsafe asset")
            target=out/"publications"/rid/a["file"]; target.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(src,target)
    (out/"catalog.json").write_text(json.dumps(data,ensure_ascii=False,sort_keys=True))
    (out/".nojekyll").touch()
if __name__=="__main__": build()
