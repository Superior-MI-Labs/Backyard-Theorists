"""Build the public site from approved version records. Standard library only."""
import datetime, hashlib, json, re, shutil
from pathlib import Path
from collections import defaultdict
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
ID = re.compile(r"[a-z0-9][a-z0-9-]*\Z")
KEY = re.compile(r"[a-z0-9][a-z0-9:-]*\Z")
EXT = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".txt", ".md", ".csv"}
CATEGORIES = {"Science","Mathematics","Philosophy","Engineering","Technology","Movies & TV","Games","Fiction & Lore","Society","Other"}
TYPES = {"supports","contradicts","extends","references","potential-equivalence","depends-on","related","constrains"}
def require(ok, msg):
    if not ok: raise ValueError(msg)
def identifier(x):
    return isinstance(x,str) and bool(ID.fullmatch(x))
def fields(obj, names):
    require(isinstance(obj,dict) and set(obj)==set(names.split()), "Unexpected or missing fields")
def strings(obj, names):
    for k in names.split():
        require(isinstance(obj[k],str) and bool(obj[k].strip()), "Empty or invalid "+k)
def validate_sources(sources):
    seen=set()
    for sid,s in sources.items():
        fields(s,"id title credit url edition accessed rights kind")
        strings(s,"id title credit url edition accessed rights kind")
        require(sid==s["id"] and identifier(sid),"Invalid source ID")
        parsed=urlsplit(s["url"])
        require(parsed.scheme in {"http","https"} and bool(parsed.hostname) and not parsed.username and not parsed.password and not any(c.isspace() or ord(c)<32 for c in s["url"]),"Unsafe source URL")
        require(s["kind"] in {"paper","reference-data","book","website","video","image","dataset","other"},"Invalid source kind")
        datetime.date.fromisoformat(s["accessed"])
        key=(s["url"],s["edition"])
        require(key not in seen,"Duplicate source URL and edition")
        seen.add(key)
def validate(records,sources=None):
    sources={} if sources is None else sources
    validate_sources(sources)
    tips = set(records)
    endpoints = set(records)
    work_versions = set()
    for rid,r in records.items():
        required=set("id work_id version supersedes title authors category summary published license concepts claims relations assets".split())
        require(isinstance(r,dict) and required<=set(r)<=required|{"collection","citations","assessments"},"Unexpected or missing record fields")
        require(r.get("collection","submission") in {"submission","foundation"},"Invalid collection")
        for group in ("citations","assessments"):
            require(isinstance(r.get(group,[]),list),"Expected list: "+group)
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
        cited=set()
        seen_citations=set()
        for c in r.get("citations",[]):
            fields(c,"target source_id locator"); strings(c,"target source_id locator")
            require(c["target"] in endpoints and c["target"].split("#")[0]==rid,"Invalid citation target")
            require(c["source_id"] in sources,"Unresolved citation source")
            key=(c["target"],c["source_id"],c["locator"])
            require(key not in seen_citations,"Duplicate citation")
            seen_citations.add(key); cited.add(c["target"])
        assessed=set()
        claim_ids={rid+"#"+c["id"] for c in r["claims"]}
        for a in r.get("assessments",[]):
            fields(a,"target evidence_kind assessment scope uncertainty attribution review")
            strings(a,"target evidence_kind assessment scope uncertainty attribution review")
            require(a["target"] in claim_ids and a["target"] in cited and a["target"] not in assessed,"Assessment needs unique cited claim")
            require(a["evidence_kind"] in {"measurement","formal-definition","mathematical-proof","documentary","experimental","testimonial","fictional-canon","other"},"Invalid evidence kind")
            require(a["assessment"] in {"reference-value","defined-exact","supported","inconclusive","unsupported","contradicted","not-assessed"},"Invalid assessment")
            require(a["review"] in {"source-checked","reviewed","disputed"},"Invalid assessment review status")
            assessed.add(a["target"])
        if r.get("collection")=="foundation":
            require(bool(r["concepts"] or r["claims"]),"Empty foundation record")
            require(all(rid+"#"+c["id"] in cited for c in r["concepts"]) and claim_ids<=assessed,"Foundation needs cited definitions and assessed claims")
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
    sources={}
    for p in sorted((root.parent/"sources").glob("*.json")):
        require(not p.is_symlink() and not p.parent.is_symlink(),"Symlink source")
        sources[p.stem]=json.loads(p.read_bytes())
    tips=validate(records,sources)
    for rid,r in records.items():
        for n in r["concepts"]: postings[n["key"]].add(rid)
    cache_file.parent.mkdir(parents=True,exist_ok=True)
    cache_file.write_text(json.dumps(new,sort_keys=True))
    return {"records":records,"current":tips,"postings":{k:sorted(v) for k,v in sorted(postings.items())},"sources":sources}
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
