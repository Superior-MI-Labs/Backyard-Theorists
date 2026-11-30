"""Explicit one-resource text retrieval; no automatic reads or persistent access."""
import argparse
import base64
import json
import os
import sys
from urllib.parse import quote
from runtime.connector import authorize,local_path,identifier,bounded,BASE

LIMIT=128*1024
MAX_REPLY=1024*1024
def extract_message(value,mid):
    if value.get("id") != mid:
        raise ValueError("Message identity mismatch")
    payload=value.get("payload",{})
    out=[]
    visited=0
    def visit(part,depth=0):
        nonlocal visited
        visited+=1
        if depth>12 or len(out)>=32 or visited>256:
            raise ValueError("Message structure limit")
        if part.get("filename") or part.get("mimeType")=="message/rfc822" or part.get("mimeType")=="multipart/related":
            return
        if any(str(h.get("name","")).lower()=="content-disposition" and str(h.get("value","")).lower().startswith("attachment") for h in part.get("headers",[])):
            return
        if part.get("mimeType")=="text/plain":
            body=part.get("body",{})
            data=body.get("data")
            if body.get("attachmentId") or not isinstance(data,str):
                return
            raw=base64.b64decode(data+"="*((-len(data))%4),altchars=b"-_",validate=True)
            out.append(raw.decode("utf-8",errors="strict"))
        elif str(part.get("mimeType","")).startswith("multipart/"):
            parts=part.get("parts",[])
            if len(parts)>64:
                raise ValueError("Message part limit")
            for child in parts:
                visit(child,depth+1)
    visit(payload)
    if not out:
        raise ValueError("No inline UTF-8 plain text body; HTML and attachments are not retrieved")
    body="\n\n".join(out)
    headers={str(h.get("name","")).lower():bounded(h.get("value"),220) for h in payload.get("headers",[]) if str(h.get("name","")).lower() in {"subject","from","to","date"}}
    return ("[Retrieved Gmail plain-text body; HTML and attachments excluded]\n"+"\n".join(k.title()+": "+v for k,v in headers.items())+"\n\n"+body).encode("utf-8")

def read_resource(provider, rid, get):
    rid=identifier(rid)
    if provider=="gmail":
        raw=get("/gmail/v1/users/me/messages/"+quote(rid,safe=""),{"format":"full"},MAX_REPLY)
        result=extract_message(json.loads(raw),rid)
    elif provider=="drive":
        path="/drive/v3/files/"+quote(rid,safe="")
        meta=json.loads(get(path,{"fields":"id,mimeType,name,modifiedTime,capabilities(canDownload)"},MAX_REPLY))
        if meta.get("id")!=rid or meta.get("capabilities",{}).get("canDownload") is not True:
            raise ValueError("Document unavailable")
        mime=meta.get("mimeType")
        if mime=="application/vnd.google-apps.document":
            result=get(path+"/export",{"mimeType":"text/plain"},LIMIT)
        elif mime in {"text/plain","text/markdown","text/csv"}:
            result=get(path,{"alt":"media"},LIMIT)
        else:
            raise ValueError("Only Google Docs and plain text/Markdown/CSV files are supported")
        result.decode("utf-8",errors="strict")
        result=("[Retrieved Drive text; name: "+bounded(meta.get("name"),180)+"; modified: "+bounded(meta.get("modifiedTime"),80)+"]\n\n").encode()+result
    else:
        raise ValueError("Unknown provider")
    if len(result)>LIMIT:
        raise ValueError("Text exceeds 128 KiB")
    return result

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider",choices=["gmail","drive"])
    parser.add_argument("--id",required=True,help="Exact provider resource ID from your own account")
    parser.add_argument("--client",required=True)
    parser.add_argument("--output",required=True,help="New .txt file outside the repository")
    args=parser.parse_args()
    rid=identifier(args.id)
    client,output=local_path(args.client),local_path(args.output)
    if output.exists() or output.suffix.lower()!=".txt":
        raise ValueError("Choose a new private .txt file")
    creds,session,metadata=authorize(args.provider,client,content=True)
    try:
        profile=metadata("/gmail/v1/users/me/profile",{"fields":"emailAddress"}) if args.provider=="gmail" else metadata("/drive/v3/about",{"fields":"user(emailAddress)"}).get("user",{})
        if not profile.get("emailAddress"):
            raise ValueError("Account identity unavailable")
        print("Selected account: "+bounded(profile["emailAddress"],254))
        print("Selected "+args.provider+" resource ID: "+rid)
        if input("Type READ to retrieve only this resource: ")!="READ":
            return
        # The transport cannot be called for any resource other than the confirmed ID.
        allowed={"/gmail/v1/users/me/messages/"+rid} if args.provider=="gmail" else {"/drive/v3/files/"+rid,"/drive/v3/files/"+rid+"/export"}
        def get(path,params,limit):
            if path not in allowed:
                raise ValueError("Resource not authorized")
            with session.get(BASE+path,params=params,headers={"Authorization":"Bearer "+creds.token},allow_redirects=False,stream=True,timeout=(5,15)) as response:
                if response.status_code!=200:
                    raise ValueError("Provider unavailable")
                out=bytearray()
                for chunk in response.iter_content(16384):
                    out.extend(chunk)
                    if len(out)>limit:
                        raise ValueError("Response exceeds limit")
                return bytes(out)
        result=read_resource(args.provider,rid,get)
        print("Retrieved "+str(len(result))+" bytes of private text.")
        if input("Type SAVE to create the private text file: ")!="SAVE":
            return
        fd=os.open(output,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
        with os.fdopen(fd,"wb") as stream:
            stream.write(result)
        print("Select this text file in local Nexus and index it explicitly.")
    finally:
        session.close()
        del creds
if __name__=="__main__":
    try:
        main()
    except Exception as exc:
        print("Content retrieval stopped: "+type(exc).__name__+". Check consent, ID, format and size limits.",file=sys.stderr)
        sys.exit(1)
