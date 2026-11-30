import {CONTENT_BYTES,SECTION_CHARS,SECTION_LIMIT,referenceMentions} from "./content.mjs";
const stamp=/^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)[.,](\d{3})$/;
function seconds(value){const m=stamp.exec(value);if(!m)return NaN;return +(m[1]||0)*3600+ +m[2]*60+ +m[3]+ +m[4]/1000}
export async function extractTranscript(file,kind){
 const bytes=await file.slice(0,CONTENT_BYTES).arrayBuffer(),text=new TextDecoder().decode(bytes).replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
 if(kind==="vtt"&&!/^WEBVTT(?:[ \t].*)?(?:\n|$)/.test(text))throw Error("Invalid WebVTT header");
 const out=[];let truncated=file.size>CONTENT_BYTES,offset=0,invalid=0;
 const blocks=[];
 for(const m of text.matchAll(/\n[ \t]*\n/g)){blocks.push({start:offset,block:text.slice(offset,m.index)});offset=m.index+m[0].length}
 blocks.push({start:offset,block:text.slice(offset)});
 for(const {start,block} of blocks){
  const lines=block.split("\n");if(!block.trim()||kind==="vtt"&&/^(?:WEBVTT(?:\s|$)|NOTE(?:\s|$)|STYLE(?:\s|$)|REGION(?:\s|$))/.test(lines[0]))continue;
  const i=lines.findIndex((s,j)=>j<2&&s.includes("-->")),timing=i>=0?lines[i].trim().match(/^(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/):null;
  if(!timing||!Number.isFinite(seconds(timing[1]))||!Number.isFinite(seconds(timing[2]))||seconds(timing[2])<seconds(timing[1])){invalid++;continue}
  const body=lines.slice(i+1).join("\n");
  if(!body.trim())continue;
  if(out.length>=SECTION_LIMIT){truncated=true;break}
  if(truncated&&file.size>CONTENT_BYTES&&start+block.length>=text.length)break;
  const cut=body.slice(0,SECTION_CHARS);if(cut.length<body.length)truncated=true;
  const a=start+lines.slice(0,i+1).join("\n").length+1;
  out.push({label:timing[1]+" → "+timing[2],locator:"Caption cue "+timing[1]+" – "+timing[2],text:cut,start:a,end:a+cut.length,startLine:1,endLine:cut.split("\n").length,references:referenceMentions(cut)});
 }
 if(!out.length&&invalid)throw Error("No valid timed caption cues");
 return {sections:out,truncated:truncated||invalid>0,bytes:bytes.byteLength,format:kind};
}
