// Explicit local derived-content import. The source hash binds bytes, not extraction accuracy.
import {CONTENT_BYTES,SECTION_LIMIT,sections,referenceMentions} from "./content.mjs";
import {extractTranscript} from "./transcript-content.mjs";
export const DERIVED_INPUT=64*1024*1024,DERIVED_PACKAGE=512*1024;
export const derivedKind=n=>n?.local&&n.type==="local-file"?(["PDF","Image"].includes(n.format)?"ocr":["Video","Audio"].includes(n.format)?"speech":null):null;
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).sort().join("|")===keys.slice().sort().join("|");
export async function readDerived(original,packageFile,node){
 const kind=derivedKind(node);
 if(!kind||!original||!packageFile||original.size>DERIVED_INPUT||packageFile.size>DERIVED_PACKAGE)throw Error("Choose a supported source up to 64 MiB and a derived package up to 512 KiB");
 const p=JSON.parse(await packageFile.text());
 if(!exact(p,["format","kind","engine","source","partial","data"])||p.format!=="nexus-derived-content-v1"||p.kind!==kind||p.engine!==(kind==="ocr"?"tesseract":"whisper.cpp")||typeof p.partial!=="boolean"||!exact(p.source,["sha256","bytes"])||p.source.bytes!==original.size||!/^[a-f0-9]{64}$/.test(p.source.sha256||""))throw Error("Invalid derived content package or source size");
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await original.arrayBuffer())),b=>b.toString(16).padStart(2,"0")).join("");
 if(digest!==p.source.sha256)throw Error("Derived content source hash does not match the selected file");
 let result;
 if(kind==="ocr"){
  if(!Array.isArray(p.data)||!p.data.length||p.data.length>8||p.data.some((v,i)=>!exact(v,["page","text"])||v.page!==i+1||typeof v.text!=="string"))throw Error("Invalid OCR page records");
  if(node.format!=="PDF"&&p.data.length!==1)throw Error("Image OCR must contain one page");
  const out=[];let total=0,truncated=p.partial;
  for(const page of p.data){
   if(total>=CONTENT_BYTES||out.length>=SECTION_LIMIT){truncated=true;break}
   const text=page.text.slice(0,CONTENT_BYTES-total),a=sections(text),room=SECTION_LIMIT-out.length;
   for(const s of a.sections.slice(0,room))out.push({...s,page:page.page,label:"OCR page "+page.page+" · "+s.label,locator:"Unreviewed OCR page "+page.page,references:referenceMentions(s.text)});
   total+=text.length;if(text.length<page.text.length||a.truncated||a.sections.length>room){truncated=true;break}
  }
  result={sections:out,truncated,extractedChars:total,pages:p.data.length};
 }else{
  if(typeof p.data!=="string"||p.data.length>CONTENT_BYTES)throw Error("Invalid speech transcript");
  result=await extractTranscript(new Blob([p.data]),"srt");
  result.sections=result.sections.map(s=>({...s,locator:"Unreviewed speech transcript · "+s.locator}));
  result.truncated=result.truncated||p.partial;
 }
 return {...result,bytes:original.size,derivedKind:kind,derivedEngine:p.engine};
}
