// Read-only session resources. Files stay in memory; no upload, persistent handle or network call.
import {CONTENT_BYTES} from "./content.mjs";
export const LOCAL_LIMIT=1000;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export const isLocalId=id=>typeof id==="string"&&/^local:[a-f0-9-]{36}:[0-9]+$/i.test(id)&&uuid.test(id.split(":")[1]);
const formats={
 pdf:["PDF","application/pdf"],png:["Image","image/png"],jpg:["Image","image/jpeg"],jpeg:["Image","image/jpeg"],gif:["Image","image/gif"],webp:["Image","image/webp"],bmp:["Image","image/bmp"],tif:["Image",null],tiff:["Image",null],
 mp4:["Video","video/mp4"],webm:["Video","video/webm"],ogv:["Video","video/ogg"],mov:["Video","video/quicktime"],mkv:["Video",null],mp3:["Audio","audio/mpeg"],wav:["Audio","audio/wav"],ogg:["Audio","audio/ogg"],m4a:["Audio","audio/mp4"],flac:["Audio","audio/flac"],
 csv:["Dataset","text/plain"],srt:["Captions","text/plain"],vtt:["Captions","text/plain"],md:["Markdown","text/plain"],txt:["Text","text/plain"],json:["Text","text/plain"],xml:["Text","text/plain"],html:["Text","text/plain"],htm:["Text","text/plain"],svg:["Text","text/plain"],js:["Text","text/plain"],mjs:["Text","text/plain"],ts:["Text","text/plain"],py:["Text","text/plain"],css:["Text","text/plain"],log:["Text","text/plain"],rtf:["Text","text/plain"],
 docx:["Document",null],doc:["Document",null],odt:["Document",null],xlsx:["Spreadsheet",null],pptx:["Document",null],zip:["Archive",null]
};
export function fileFormat(name){const [format,mime]=(Object.hasOwn(formats,String(name).split(".").at(-1).toLowerCase())?formats[String(name).split(".").at(-1).toLowerCase()]:["File",null]);return {format,mime}}
// Presentation only: file kind never grants viewer or retrieval authority.
export function resourcePresentation(n){
 if(!n)return null;
 if(n.external&&n.resourceKind==="repository")return {label:"Repository",icon:"repository"};
 if(n.external&&n.resourceKind==="directory")return {label:"Directory",icon:"folder"};
 if(n.external&&n.resourceKind==="video")return {label:"Video",icon:"film"};
 if(n.external&&n.resourceKind==="episode")return {label:"Episode",icon:"film"};
 if(n.external&&n.resourceKind==="series")return {label:"Series",icon:"film"};
 if(n.external&&n.resourceKind==="season")return {label:"Season",icon:"folder"};
 if(n.external&&n.resourceKind==="channel")return {label:"Channel",icon:"user"};
 if(n.external&&n.resourceKind==="webpage")return {label:"Website",icon:"globe"};
 if(!["material","local-file"].includes(n.type)&&!(n.external&&n.resourceKind==="file"))return null;
 const name=n.label||"",ext=name.split(".").at(-1).toLowerCase(),format=n.format||fileFormat(name).format;
 const icon=format==="Image"?"image":format==="Video"?"film":format==="Audio"?"audio":["Dataset","Spreadsheet"].includes(format)?"table":/^(?:js|mjs|cjs|ts|tsx|jsx|py|css|html|htm|xml|json|yaml|yml|rs|go|c|h|cpp|java|sh|sql|toml)$/.test(ext)?"code":"file";
 return {label:format,icon};
}
// Published assets are restricted by the canonical publication pipeline.
// Local resources additionally support browser-safe media and inert text.
const publishedExtensions=new Set(["pdf","png","jpg","jpeg","webp","gif","txt","md","csv"]);
export function publishedFormat(name){return publishedExtensions.has(String(name).split(".").at(-1).toLowerCase())?fileFormat(name):{format:"File",mime:null}}
export function resourceViewer(n){
 if(!n)return null;
 if(n.local&&n.type==="local-section"&&isLocalId(n.id)&&n.visibility==="session-private"&&typeof n.text==="string")return {kind:"text",mime:"text/plain",quick:true,source:"section"};
 let spec;
 if(n.local&&n.type==="local-file"&&isLocalId(n.id)){
  spec=fileFormat(n.label);if(!spec.mime||n.mime!==spec.mime||n.format!==spec.format)return null;
 }else if(!n.local&&n.type==="material"&&n.visibility!=="session-private"&&typeof n.record?.id==="string"&&typeof n.item?.file==="string"){
  spec=publishedFormat(n.item.file);
  if(!spec.mime||n.format!==spec.format||n.url!=="publications/"+encodeURIComponent(n.record.id)+"/"+encodeURIComponent(n.item.file))return null;
 }else return null;
 const kind=spec.format==="PDF"?"pdf":spec.mime.startsWith("image/")?"image":spec.mime.startsWith("video/")?"video":spec.mime.startsWith("audio/")?"audio":spec.format==="Dataset"?"table":"text";
 return {kind,mime:spec.mime,quick:["image","video","audio"].includes(kind)||(n.local&&["text","table"].includes(kind)),source:n.local?"local":"published"};
}
// Graph thumbnails are bounded still-image representations; never load external providers.
export function thumbnailEligible(n){
 const v=resourceViewer(n);
 return v?.kind==="image"&&["image/png","image/jpeg","image/webp","image/bmp"].includes(v.mime)&&(!n.local||Number.isSafeInteger(n.size)&&n.size<=4*1024*1024);
}
export function thumbnailTargets(entries,camera,scale,selected,limit=12){
 if(!Number.isFinite(scale)||scale<.9||!Array.isArray(camera)||camera.length!==4||!camera.every(Number.isFinite))return [];
 const [x,y,w,h]=camera;
 return entries.filter(e=>e.x>=x&&e.x<=x+w&&e.y>=y&&e.y<=y+h).sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)||Math.hypot(a.x-x-w/2,a.y-y-h/2)-Math.hypot(b.x-x-w/2,b.y-y-h/2)||a.id.localeCompare(b.id)).slice(0,Math.max(0,Math.min(12,limit))).map(e=>e.id);
}
function partsFor(file,directory){
 const path=directory?file.webkitRelativePath:file.name;
 if(typeof path!=="string"||!path||path.length>2048||path.includes("\\")||/[\x00-\x1f]/.test(path))throw Error("Unsupported file path");
 const parts=path.split("/");
 if(parts.length>32||parts.some(s=>!s||s==="."||s===".."||s.length>255)||(!directory&&parts.length!==1)||parts.at(-1)!==file.name)throw Error("Unsupported file path");
 return parts;
}
export function localCollection(files,{directory=false,collection=crypto.randomUUID()}={}){
 if(!uuid.test(collection))throw Error("Invalid collection identity");
 const list=Array.from(files||[]);if(!list.length)throw Error("No files selected");
 if(list.length>LOCAL_LIMIT-1)throw Error("Choose a smaller selection (up to 999 files and 1000 total resource nodes).");
 const nodes=[],edges=[],handles=new Map(),folders=new Map(),paths=new Set();
 const create=(type,label,extra={})=>{
  if(nodes.length>=LOCAL_LIMIT)throw Error("Selection exceeds 1000 resource nodes; choose a smaller folder.");
  const n={id:"local:"+collection+":"+nodes.length,type,label,local:true,collection:"local",collectionId:collection,visibility:"session-private",...extra};nodes.push(n);return n;
 };
 const root=create("local-folder",directory?"Selected directory":"Selected files",{description:"Browser-selected local collection",root:true,capabilities:["inspect","expand","drilldown"]});
 const connect=(from,to)=>edges.push({from:from.id,to:to.id,type:"local-contains",origin:"local",source:"Browser-selected folder structure",attribution:"Local file selection"});
 for(const f of list){
  if(typeof f?.slice!=="function"||!Number.isSafeInteger(f.size)||f.size<0)throw Error("Invalid selected file");
  const parts=partsFor(f,directory),path=parts.join("/");
  if(directory&&(paths.has(path)||folders.has(path)||parts.slice(0,-1).some((_,i)=>paths.has(parts.slice(0,i+1).join("/")))))throw Error("Duplicate or conflicting relative file path");paths.add(path);
  let parent=root;
  for(let i=0;i<parts.length-1;i++){
   const k=parts.slice(0,i+1).join("/");
   if(!folders.has(k)){const n=create("local-folder",parts[i],{description:"Local folder",capabilities:["inspect","expand","drilldown"]});folders.set(k,n);connect(parent,n)}
   parent=folders.get(k);
  }
  const {format,mime}=fileFormat(f.name),n=create("local-file",f.name,{format,mime,description:format+" · "+f.size+" bytes",size:f.size,modified:Number.isFinite(f.lastModified)?f.lastModified:0,capabilities:["inspect","download",...(mime?["preview"]:[])]});
  handles.set(n.id,f);connect(parent,n);
 }
 return {collection,root:root.id,nodes,edges,handles};
}
// Explicit user-pasted text is an ordinary private text resource, not a trusted browser capture.
// Keep its source label separate from file names and never interpret its text as instructions.
export function selectedTextCollection(title,text,{collection=crypto.randomUUID()}={}){
 if(typeof title!=="string"||!title.trim()||title.length>180||/[\x00-\x1f\x7f]/.test(title))throw Error("Enter a source label of up to 180 characters");
 if(typeof text!=="string"||!text.trim()||text.length>CONTENT_BYTES)throw Error("Enter nonempty selected text within the 128 KiB limit");
 const blob=new Blob([text],{type:"text/plain"});
 if(blob.size>CONTENT_BYTES)throw Error("Selected text exceeds 128 KiB UTF-8");
 const file=Object.assign(blob,{name:"Selection.txt",lastModified:0});
 const batch=localCollection([file],{collection});
 batch.nodes[0].label=title.trim();
 batch.nodes[0].description="User-pasted source selection · origin not verified";
 batch.nodes[1].description="User-pasted text · "+blob.size+" bytes · origin not verified";
 batch.nodes[1].source="User-pasted selection; source label supplied by user, not independently verified";
 batch.edges[0].source="Explicit user-pasted selection";
 batch.edges[0].attribution="User-provided text";
 return batch;
}
export function previewBlob(file,node){
 if(!file||!node?.mime)throw Error("No safe preview available");
 // Ignore caller MIME; only fixed allowlisted extension mapping is used. HTML/SVG are text.
 const spec=fileFormat(node.label);if(!spec.mime||spec.mime!==node.mime)throw Error("Unsupported preview");
 return file.slice(0,file.size,spec.mime);
}
export function hasLocalState(v){
 if(!v||typeof v!=="object")return false;
 const all=[v,...(Array.isArray(v.drillStack)?v.drillStack.map(f=>f?.state):[])];
 const arr=v=>Array.isArray(v)?v:[];
 return all.some(s=>s&&([s.focus,s.selected,s.preview,s.tab,s.scope?.root,...arr(s.visible),...arr(s.expanded),...arr(s.trail),...arr(s.multi),...arr(s.hidden),...arr(s.positions).map(p=>p?.[0])].some(isLocalId)||arr(s.hiddenEdges).some(e=>typeof e==="string"&&e.includes("local:"))));
}
