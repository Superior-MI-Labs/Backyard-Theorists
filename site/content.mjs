// Local, deterministic content projection. No network, execution or inference of truth.
export const CONTENT_BYTES=128*1024, SECTION_CHARS=4096, SECTION_LIMIT=32;
export const canIndex=n=>n?.type==="local-file"&&n.mime==="text/plain";
const title=s=>s.replace(/^#{1,6}\s+/,"").trim().slice(0,100);
const heading=s=>/^#{1,6}\s+\S/.test(s);
export function sections(text){
 const result=[];let start=0,offset=0,label="",line=1,startLine=1;
 const emit=end=>{
  if(end<=start)return;
  const body=text.slice(start,end);
  if(body.trim())result.push({label:label||"Text section "+(result.length+1),text:body,start,end,startLine,endLine:startLine+(body.match(/\n/g)||[]).length-(body.endsWith("\n")?1:0)});
  start=end;startLine=line;label="";
 };
 while(offset<text.length&&result.length<SECTION_LIMIT){
  const next=text.indexOf("\n",offset),end=next<0?text.length:next+1;
  const raw=text.slice(offset,end);
  if(heading(raw)&&offset>start){emit(offset);if(result.length>=SECTION_LIMIT)break}
  if(heading(raw)&&offset===start)label=title(raw);
  if(end-start>SECTION_CHARS){
   if(offset>start){emit(offset);if(result.length>=SECTION_LIMIT)break;continue}
   // A very long line is split by character offset, not invented line breaks.
   let cut=Math.min(end,start+SECTION_CHARS);
   if(/[\uD800-\uDBFF]/.test(text[cut-1])&&/[\uDC00-\uDFFF]/.test(text[cut]||""))cut--;
   offset=cut;emit(cut);continue;
  }
  offset=end;if(raw.endsWith("\n"))line++;
 }
 if(result.length<SECTION_LIMIT&&offset>start)emit(offset);
 return {sections:result,truncated:offset<text.length};
}
export function referenceMentions(text){
 const refs=[],seen=new Set();
 const pattern=/https?:\/\/[^\s<>"\x60]+|\b10\.\d{4,9}\/[^\s<>"\x60]+/gi;
 for(const m of text.matchAll(pattern)){
  const value=m[0].replace(/[.,;:)\]}]+$/,"");
  if(value.length>512||!value||seen.has(value))continue;
  seen.add(value);refs.push({value,offset:m.index});
  if(refs.length===24)break;
 }
 return refs;
}
export async function extractContent(file,node){
 if(!canIndex(node)||!file)throw Error("Content indexing supports selected plain-text formats only.");
 const bytes=await file.slice(0,CONTENT_BYTES).arrayBuffer(),text=new TextDecoder().decode(bytes,{stream:file.size>CONTENT_BYTES});
 const result=sections(text);
 return {sections:result.sections.map(s=>({...s,references:referenceMentions(s.text)})),truncated:file.size>CONTENT_BYTES||result.truncated,bytes:bytes.byteLength};
}
const escape=s=>s.replace(/[.*+?^\${}()|[\]\\]/g,"\\$&");
export function lexicalCandidates(section,nodes,limit=12){
 const text=section.text||"",out=[];
 for(const n of nodes){
  if(n.local||!["topic","concept","external","work"].includes(n.type))continue;
  const label=n.label?.trim();if(!label||label.length<4||label.length>100)continue;
  const match=new RegExp("(^|[^\\p{L}\\p{N}_])("+escape(label)+")(?=$|[^\\p{L}\\p{N}_])","iu").exec(text);
  if(match)out.push({id:n.id,match:match[2],offset:match.index+match[1].length});
  if(out.length>=limit)break;
 }
 return out;
}
export function referenceKey(v){
 if(typeof v!=="string")return null;
 const bare=/^10\.\d{4,9}\/\S+$/i.test(v)?v:null;
 if(bare)return "doi:"+bare.toLowerCase();
 try{const u=new URL(v);if(!["http:","https:"].includes(u.protocol)||u.username||u.password)return null;
  if(u.hostname==="doi.org"||u.hostname==="dx.doi.org"){const d=decodeURIComponent(u.pathname.slice(1));return /^10\.\d{4,9}\/\S+$/i.test(d)?"doi:"+d.toLowerCase():null}
  // Preserve path, query and fragment: different revisions/locators are not automatically equivalent.
  return u.href;
 }catch{return null}
}
export function exactReferences(section,nodes,limit=24){
 const refs=new Map();
 for(const r of section.references||[]){const key=referenceKey(r.value);if(key&&!refs.has(key))refs.set(key,r)}
 const out=[];
 for(const n of nodes){
  if(n.local||!["source","external"].includes(n.type))continue;
  const key=referenceKey(n.type==="source"?n.source?.url:n.url),ref=refs.get(key);
  if(ref)out.push({id:n.id,match:ref.value,offset:ref.offset});
  if(out.length>=limit)break;
 }
 return out;
}
