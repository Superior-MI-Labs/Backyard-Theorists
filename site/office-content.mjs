// Read selected XML parts only. Never resolve package relationships, external links or execute Office content.
import {CONTENT_BYTES,SECTION_LIMIT,sections,referenceMentions} from "./content.mjs";
const MAX_INPUT=16*1024*1024,MAX_PART=1024*1024,MAX_ENTRIES=2048,MAX_PARTS=16;
const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const A="http://schemas.openxmlformats.org/drawingml/2006/main";
const O="urn:oasis:names:tc:opendocument:xmlns:text:1.0";
const decode=new TextDecoder("utf-8",{fatal:true});
const fail=()=>{throw Error("Unsupported or damaged Office ZIP package")};
export function zipDirectory(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=i=>d.getUint16(i,true),u32=i=>d.getUint32(i,true);
 if(bytes.length<22||bytes.length>MAX_INPUT)fail();
 let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))fail();
 const count=u16(end+10),size=u32(end+12),start=u32(end+16);if(count>MAX_ENTRIES||start+size!==end)fail();
 const entries=new Map();let at=start;
 for(let i=0;i<count;i++){
  if(at+46>end||u32(at)!==0x02014b50)fail();
  const flags=u16(at+8),method=u16(at+10),compressed=u32(at+20),plain=u32(at+24),n=u16(at+28),extra=u16(at+30),comment=u16(at+32),offset=u32(at+42),next=at+46+n+extra+comment;
  if(next>end||!n||n>1024||offset+30>start||u16(at+34)||compressed===0xffffffff||plain===0xffffffff)fail();
  const name=decode.decode(bytes.subarray(at+46,at+46+n));
  if(name.startsWith("/")||name.includes("\\")||name.split("/").some(v=>v===".."||v===".")||entries.has(name)||/[\x00-\x1f]/.test(name))fail();
  entries.set(name,{flags,method,compressed,plain,offset,crc:u32(at+16)});at=next;
 }
 if(at!==end)fail();
 return {entries,bytes,start};
}
function crc32(bytes){let crc=-1;for(const b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^-1)>>>0}
export async function readPart(zip,name){
 const e=zip.entries.get(name);if(!e)throw Error("Required Office part is missing: "+name);
 if(e.flags&0x41||![0,8].includes(e.method)||e.plain>MAX_PART||e.compressed>MAX_INPUT)throw Error("Encrypted, unsupported or oversized Office XML part");
 const b=zip.bytes,d=new DataView(b.buffer,b.byteOffset,b.byteLength),o=e.offset;
 if(d.getUint32(o,true)!==0x04034b50||d.getUint16(o+6,true)!==e.flags||d.getUint16(o+8,true)!==e.method)fail();
 const n=d.getUint16(o+26,true),x=d.getUint16(o+28,true),start=o+30+n+x;
 if(start+e.compressed>zip.start||decode.decode(b.subarray(o+30,o+30+n))!==name)fail();
 const input=b.subarray(start,start+e.compressed);
 let result;
 if(e.method===0){result=input}
 else{
  const reader=new Blob([input]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),chunks=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;
   if(total>e.plain||total>MAX_PART){await reader.cancel();throw Error("Office decompression limit exceeded")}chunks.push(value)}
  }finally{reader.releaseLock()}
  result=new Uint8Array(total);let at=0;for(const c of chunks){result.set(c,at);at+=c.length}
 }
 if(result.length!==e.plain||crc32(result)!==e.crc)fail();
 return decode.decode(result);
}
export function xml(source){
 if(/<!\s*(DOCTYPE|ENTITY)/i.test(source)||source.includes("\u0000"))throw Error("Office XML declarations/entities are not supported");
 const d=new DOMParser().parseFromString(source,"application/xml");
 if(d.getElementsByTagNameNS("*","parsererror").length)throw Error("Invalid Office XML");
 return d;
}
function paragraphs(d,ns,names){
 const out=[];
 for(const p of d.getElementsByTagNameNS(ns,"*")){
  if(!names.includes(p.localName))continue;
  if(ns===O){out.push(p.textContent||"");continue}
  const text=[...p.getElementsByTagNameNS(ns,"t")].map(t=>t.textContent||"").join("");
  if(text)out.push(text)
 }
 return out.join("\n");
}
export async function extractOffice(file,kind){
 if(file.size>MAX_INPUT)throw Error("Office file exceeds the 16 MiB input limit");
 const zip=zipDirectory(new Uint8Array(await file.arrayBuffer()));
 let parts,ns,names;
 if(kind==="docx"){parts=["word/document.xml"];ns=W;names=["p"]}
 else if(kind==="odt"){parts=["content.xml"];ns=O;names=["p","h"]}
 else if(kind==="pptx"){parts=[...zip.entries.keys()].filter(k=>/^ppt\/slides\/slide[1-9]\d*\.xml$/.test(k)).sort((a,b)=>Number(a.match(/\d+/)[0])-Number(b.match(/\d+/)[0]));ns=A;names=["p"]}
 else throw Error("Unsupported Office format");
 if(!parts.length)throw Error("No supported document parts");
 const out=[];let total=0,truncated=parts.length>MAX_PARTS;
 for(const part of parts.slice(0,MAX_PARTS)){
  if(total>=CONTENT_BYTES||out.length>=SECTION_LIMIT){truncated=true;break}
  const source=await readPart(zip,part),d=xml(source),text=paragraphs(d,ns,names),room=CONTENT_BYTES-total,body=text.slice(0,room);
  const a=sections(body),remaining=SECTION_LIMIT-out.length;
  for(const s of a.sections.slice(0,remaining))out.push({...s,part,label:(kind==="pptx"?part.split("/").at(-1).replace(".xml","")+" · ":"")+s.label,references:referenceMentions(s.text)});
  total+=body.length;if(body.length<text.length||a.truncated||a.sections.length>remaining){truncated=true;break}
 }
 return {sections:out,truncated,bytes:file.size,extractedChars:total,format:kind};
}
