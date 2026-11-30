// Local, deterministic content projection. No network, execution or inference of truth.
export const CONTENT_BYTES=128*1024, SECTION_CHARS=4096, SECTION_LIMIT=32;
export const PDF_BYTES=16*1024*1024, PDF_PAGES=16;
export const officeKind=n=>["docx","pptx","odt","xlsx"].includes(String(n?.label||"").split(".").at(-1).toLowerCase())?String(n.label).split(".").at(-1).toLowerCase():null;
export const transcriptKind=n=>["srt","vtt"].includes(String(n?.label||"").split(".").at(-1).toLowerCase())?String(n.label).split(".").at(-1).toLowerCase():null;
export const canIndex=n=>n?.type==="local-file"&&(n.mime==="text/plain"||n.format==="PDF"||!!officeKind(n));
export const contentBudget=n=>n.format==="PDF"?"PDF text: up to 16 MiB input, 16 pages and 32 sections; no OCR.":officeKind(n)==="xlsx"?"Workbook cells and cached formula values: up to 16 MiB, 12 sheets, 200 rows per sheet, 2000 cells and 32 sections.":transcriptKind(n)?"Timed caption cues: up to 128 KiB and 32 cues. No audio transcription.":officeKind(n)?"Office XML text: up to 16 MiB package, 16 parts, 1 MiB per XML part and 32 sections.":"UTF-8 text: up to 128 KiB and 32 sections.";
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
 if(!canIndex(node)||!file)throw Error("Unsupported content format");
 if(node.format==="PDF"){const {extractPdf}=await import("./pdf-content.mjs");return extractPdf(file)}
 if(officeKind(node)==="xlsx"){const {extractSpreadsheet}=await import("./spreadsheet-content.mjs");return extractSpreadsheet(file)}
 if(transcriptKind(node)){const {extractTranscript}=await import("./transcript-content.mjs");return extractTranscript(file,transcriptKind(node))}
 if(officeKind(node)){const {extractOffice}=await import("./office-content.mjs");return extractOffice(file,officeKind(node))}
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

// Incremental postings, scoped to indexed private sections. No all-pairs graph.
const STOP=new Set("about above after again also among and are because been before being between both can could does each first from have having here into just like more most much must only other over same should some such than that their them then there these they this those through under until upon using very was were what when where which while will with would your page section document text figure table".split(" "));
const words=s=>[...new Set((s.toLowerCase().match(/[\p{L}][\p{L}\p{N}-]{3,39}/gu)||[]).filter(w=>!STOP.has(w)))].slice(0,256);
export function createSectionIndex(){
 const postings=new Map(),entries=new Map();
 function remove(id){const e=entries.get(id);if(!e)return;for(const k of e.keys){const set=postings.get(k);set.delete(id);if(!set.size)postings.delete(k)}entries.delete(id)}
 function add(n){remove(n.id);const refs=[...new Set((n.references||[]).map(r=>referenceKey(r.value)).filter(Boolean))].slice(0,24),terms=words(n.text||"");
  const keys=[...refs.map(v=>"r:"+v),...terms.map(v=>"t:"+v)];entries.set(n.id,{parent:n.parent,keys});
  for(const k of keys){if(!postings.has(k))postings.set(k,new Set());postings.get(k).add(n.id)}
 }
 function related(id,limit=12){
  const origin=entries.get(id);if(!origin)return [];
  const scores=new Map();
  for(const k of origin.keys){const set=postings.get(k);if(!set)continue;
   if(k.startsWith("t:")&&set.size>Math.max(8,Math.ceil(entries.size*.4)))continue;
   for(const target of set){if(target===id||entries.get(target).parent===origin.parent)continue;
    if(!scores.has(target))scores.set(target,{id:target,refs:[],terms:[],score:0});
    const v=scores.get(target);if(k.startsWith("r:")){v.refs.push(k.slice(2));v.score+=10}else{v.terms.push(k.slice(2));v.score+=1/Math.sqrt(set.size)}
   }
  }
  return [...scores.values()].filter(v=>v.refs.length||v.terms.length>=2).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit).map(v=>({id:v.id,refs:v.refs.slice(0,8).sort(),terms:v.terms.slice(0,8).sort()}));
 }
 return {add,remove,related};
}
