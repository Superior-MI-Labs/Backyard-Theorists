import {zipDirectory,readPart,xml} from "./office-content.mjs";
import {CONTENT_BYTES,SECTION_LIMIT,SECTION_CHARS,referenceMentions} from "./content.mjs";
const S="http://schemas.openxmlformats.org/spreadsheetml/2006/main",R="http://schemas.openxmlformats.org/officeDocument/2006/relationships",P="http://schemas.openxmlformats.org/package/2006/relationships";
const children=(e,ns,name)=>[...e.children].filter(x=>x.namespaceURI===ns&&x.localName===name);
const nodes=(e,ns,name)=>[...e.getElementsByTagNameNS(ns,name)];
const raw=e=>e?.textContent||"";
const rich=e=>nodes(e,S,"t").filter(t=>t.parentElement?.localName!=="rPh").map(raw).join("");
const MAX_SHEETS=12,MAX_ROWS=200,MAX_CELLS=2000;
function partPath(v){
 // Internal worksheet paths only, no external relationships, traversal, query or fragment.
 if(typeof v!=="string")return null;
 const part=v.startsWith("/xl/")?v.slice(1):"xl/"+v;
 return /^xl\/worksheets\/[A-Za-z0-9_.-]+\.xml$/.test(part)?part:null
}
export async function extractSpreadsheet(file){
 if(file.size>16*1024*1024)throw Error("Spreadsheet exceeds 16 MiB");
 const zip=zipDirectory(new Uint8Array(await file.arrayBuffer())),book=xml(await readPart(zip,"xl/workbook.xml")),rels=xml(await readPart(zip,"xl/_rels/workbook.xml.rels"));
 const targets=new Map();
 for(const x of nodes(rels,P,"Relationship")){
  if(x.getAttribute("TargetMode")==="External"||x.getAttribute("Type")!==R+"/worksheet")continue;
  const target=partPath(x.getAttribute("Target"));if(target)targets.set(x.getAttribute("Id"),target);
 }
 const shared=zip.entries.has("xl/sharedStrings.xml")?nodes(xml(await readPart(zip,"xl/sharedStrings.xml")),S,"si").map(rich):[];
 const sheets=nodes(book,S,"sheet"),out=[];let total=0,cells=0,truncated=sheets.length>MAX_SHEETS;
 for(const sh of sheets.slice(0,MAX_SHEETS)){
  if(out.length>=SECTION_LIMIT||total>=CONTENT_BYTES||cells>=MAX_CELLS){truncated=true;break}
  const part=targets.get(sh.getAttributeNS(R,"id"));
  if(!part){truncated=true;continue}
  const name=(sh.getAttribute("name")||"Worksheet").slice(0,100),d=xml(await readPart(zip,part)),rows=nodes(d,S,"row");
  if(rows.length>MAX_ROWS)truncated=true;
  let body="",first=null,last=null,offset=0;
  function flush(){
   if(!body)return;
   out.push({label:name+" · "+first+(last!==first?"–"+last:""),part,locator:"Worksheet "+name+" · cells "+first+(last!==first?"–"+last:""),text:body,start:offset,end:offset+body.length,startLine:1,endLine:body.split("\n").length-1,references:referenceMentions(body)});
   offset+=body.length;body="";first=last=null;
  }
  rowLoop: for(const row of rows.slice(0,MAX_ROWS)){
   for(const c of children(row,S,"c")){
    if(cells>=MAX_CELLS||out.length>=SECTION_LIMIT){truncated=true;break rowLoop}
    cells++;
    const ref=c.getAttribute("r");
    if(!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(ref||"")){truncated=true;continue}
    const t=c.getAttribute("t"),f=children(c,S,"f")[0],v=children(c,S,"v")[0];let value=raw(v);
    if(t==="s"){if(!/^\d+$/.test(value)||Number(value)>=shared.length){truncated=true;continue}value=shared[Number(value)]}
    else if(t==="inlineStr")value=rich(c);
    // Retain formula and cached value separately. Do not recalculate or format numbers as dates.
    if(!f&&!v&&t!=="inlineStr")continue;
    const original=ref+": "+(f?"formula "+JSON.stringify(raw(f))+"; cached "+(v?JSON.stringify(value):"[absent]"):JSON.stringify(value))+"\n";
    let line=original;
    if(line.length>SECTION_CHARS){line=line.slice(0,SECTION_CHARS-2)+"…\n";truncated=true}
    if(total+line.length>CONTENT_BYTES){truncated=true;break rowLoop}
    if(body.length+line.length>SECTION_CHARS)flush();
    if(out.length>=SECTION_LIMIT){truncated=true;break rowLoop}
    first??=ref;last=ref;body+=line;total+=line.length;
   }
   if(cells>=MAX_CELLS||out.length>=SECTION_LIMIT||total>=CONTENT_BYTES){truncated=true;break}
  }
  if(out.length<SECTION_LIMIT)flush();else if(body)truncated=true;
 }
 return {sections:out,truncated,bytes:file.size,extractedChars:total,format:"xlsx"};
}
