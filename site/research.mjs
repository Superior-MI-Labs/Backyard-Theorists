// Private notebook schema. Only IDs, view state and citation metadata are persisted.
import {parseExternal} from "./providers.mjs";
import {isLocalId,hasLocalState} from "./resources.mjs";
const LIMIT=100, MAX_CANVASES=20, MAX_CITATIONS=100, MAX_RELATIONS=100;
export const PRIVATE_PREDICATES=["Related hypothesis","Possible analogy","Potential support","Potential conflict","Proposed dependency","Research question"];
const string=(v,n)=>typeof v==="string"?v.slice(0,n):"";
const id=v=>typeof v==="string"&&v.length>0&&v.length<=700&&!/[\x00-\x1f]/.test(v)&&(!v.startsWith("external:")||!!parseExternal(v));
const ids=(v,n=LIMIT)=>Array.isArray(v)?[...new Set(v.filter(id))].slice(0,n):[];
const finite=v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=1000000;
const choice=(v,allowed,defaultValue)=>allowed.includes(v)?v:defaultValue;
const date=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))?v.slice(0,40):"";
export function safeSourceUrl(v){
 if(typeof v!=="string"||v.length>1800)return "";
 try{const u=new URL(v);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:""}catch{return ""}
}
export function drillScope(v){
 if(!v||!id(v.root)||!(v.group===null||typeof v.group==="string"&&v.group.length<=500))return null;
 return {root:v.root,group:v.group,...(v.direction==="outgoing"?{direction:"outgoing"}:{})};
}
export function canvasState(v={},includeDrill=true){
 if(!v||typeof v!=="object")v={};
 const positions=Array.isArray(v.positions)?v.positions.filter(p=>Array.isArray(p)&&id(p[0])&&finite(p[1]?.x)&&finite(p[1]?.y)).slice(0,LIMIT).map(([k,p])=>[k,{x:p.x,y:p.y}]):[];
 const camera=Array.isArray(v.camera)&&v.camera.length===4&&v.camera.every(finite)&&v.camera[2]>0&&v.camera[3]>0?v.camera.slice():null;
 return {view:"graph",focus:id(v.focus)?v.focus:null,selected:id(v.selected)?v.selected:null,edge:null,tab:null,compare:null,
 visible:ids(v.visible),expanded:ids(v.expanded),preview:id(v.preview)?v.preview:null,trail:ids(v.trail),positions,
 multi:ids(v.multi),hidden:ids(v.hidden),hiddenEdges:Array.isArray(v.hiddenEdges)?[...new Set(v.hiddenEdges.filter(x=>typeof x==="string"&&x.length<=4000))].slice(0,2000):[],spotlight:v.spotlight===true,query:string(v.query,120),category:string(v.category,80),
 collection:choice(v.collection,["","submission","foundation","external","local"],""),type:string(v.type,40),
 origin:choice(v.origin,["","explicit","structural","discovered","external","private","local"],""),lens:string(v.lens,40)||"Explorer",historical:v.historical!==false,isolate:v.isolate===true,camera,scope:drillScope(v.scope),
 drillStack:includeDrill&&Array.isArray(v.drillStack)?v.drillStack.slice(-8).filter(x=>x&&x.state&&typeof x.state==="object").map(x=>({label:string(x.label,180),state:canvasState(x.state,false)})):[]};
}
export function missingExternal(canvas,has){
 const c=canvasState(canvas);
 const all=[c,...c.drillStack.map(f=>f.state)];
 return [...new Set(all.flatMap(s=>[s.focus,s.selected,s.preview,s.scope?.root,...s.visible,...s.expanded,...s.trail,...s.positions.map(p=>p[0])]).filter(v=>parseExternal(v)&&!has(v)))].slice(0,LIMIT);
}
export function citationRecord(v){
 if(!v||!id(v.id)||isLocalId(v.id)||!string(v.title,180))return null;
 const url=safeSourceUrl(v.url);if(!url)return null;
 return {id:v.id,title:string(v.title,180),url,credit:string(v.credit,500),license:string(v.license,500),revision:string(v.revision,200),retrieved:date(v.retrieved),locator:string(v.locator,500),context:string(v.context,500)};
}
export function privateRelation(v){
 if(!v||isLocalId(v.from)||isLocalId(v.to)||typeof v.id!=="string"||!/^proposal-[a-z0-9-]{1,80}$/.test(v.id)||!id(v.from)||!id(v.to)||v.from===v.to||!PRIVATE_PREDICATES.includes(v.predicate)||!string(v.reason,2000).trim())return null;
 const evidence=Array.isArray(v.evidence)?v.evidence.slice(0,6).filter(x=>x&&id(x.id)&&!isLocalId(x.id)).map(x=>({id:x.id,revision:string(x.revision,200),locator:string(x.locator,1000)})):[];
 return {id:v.id,from:v.from,to:v.to,predicate:v.predicate,reason:string(v.reason,2000).trim(),created:date(v.created),...(evidence.length?{evidence,attribution:string(v.attribution,200)||"Private research workspace"}:{})};
}
export function putRelation(local,v){
 const relation=privateRelation(v);if(!relation)throw Error("Select two different nodes, a relationship and a reason.");
 if(local.relations.length>=MAX_RELATIONS&&!local.relations.some(x=>x.id===relation.id))throw Error("Private relationship limit reached.");
 return normalizeResearch({...local,relations:[relation,...local.relations.filter(x=>x.id!==relation.id)]});
}
const findingId=v=>typeof v==="string"&&/^finding-[a-z0-9-]{1,80}$/.test(v);
export function findingRecord(v){
 if(!v||!findingId(v.id)||!string(v.goal,500).trim()||!string(v.finding,3000).trim()||!string(v.model,200)||!Array.isArray(v.sources)||!v.sources.length||v.sources.length>12||v.sources.some(s=>!s||!id(s.id)||isLocalId(s.id)))return null;
 if(v.parentId!=null&&(!findingId(v.parentId)||v.parentId===v.id))return null;
 const sources=v.sources.map(s=>({id:s.id,label:string(s.label,180),revision:string(s.revision,200),locator:string(s.locator,1000)}));
 return {id:v.id,goal:string(v.goal,500),finding:string(v.finding,3000),model:string(v.model,200),mode:string(v.mode,40),created:date(v.created),sources,status:"unreviewed",...(v.parentId?{parentId:v.parentId}:{})};
}
export function addFinding(local,v){
 const finding=findingRecord(v);if(!finding)throw Error("A finding requires inspected public sources");
 const existing=local.findings.find(f=>f.id===finding.id);
 if(existing){if(JSON.stringify(existing)===JSON.stringify(finding))return local;throw Error("Finding identity already exists with different content");}
 if(finding.parentId&&!local.findings.some(f=>f.id===finding.parentId))throw Error("Parent finding unavailable");
 if(local.findings.length>=20)throw Error("Finding limit reached; export or remove an existing finding.");
 return normalizeResearch({...local,findings:[finding,...local.findings.filter(f=>f.id!==finding.id)]});
}
export function normalizeResearch(v){
 if(!v||typeof v!=="object")v={};
 const canvases=Array.isArray(v.canvases)?v.canvases.slice(0,MAX_CANVASES).filter(c=>c&&typeof c.name==="string"&&c.name.trim()&&c.state&&typeof c.state==="object"&&!hasLocalState(c.state)).map(c=>({name:string(c.name.trim(),80),saved:date(c.saved),state:canvasState(c.state)})):[];
 const citations=Array.isArray(v.citations)?v.citations.slice(0,MAX_CITATIONS).map(citationRecord).filter(Boolean):[];
 const relations=Array.isArray(v.relations)?v.relations.slice(0,MAX_RELATIONS).map(privateRelation).filter(Boolean):[];
 const findings=Array.isArray(v.findings)?v.findings.slice(0,20).map(findingRecord).filter(Boolean):[];
 return {findings:[...new Map(findings.map(x=>[x.id,x])).values()],relations:[...new Map(relations.map(x=>[x.id,x])).values()],pins:ids(v.pins).filter(x=>!isLocalId(x)),notes:string(v.notes,200000),canvases:[...new Map(canvases.map(c=>[c.name,c])).values()],citations:[...new Map(citations.map(c=>[JSON.stringify([c.id,c.revision,c.locator]),c])).values()]};
}
export function saveCanvas(local,name,state,now=new Date().toISOString()){
 if(hasLocalState(state))throw Error("Local-file canvases are session-only. Remove local resources from the canvas before saving.");
 const title=string(name,80).trim();if(!title)throw Error("Enter a canvas name");
 const item={name:title,saved:now,state:canvasState(state)};
 return normalizeResearch({...local,canvases:[item,...local.canvases.filter(c=>c.name!==title)].slice(0,MAX_CANVASES)});
}
export function addCitation(local,value){
 const c=citationRecord(value);if(!c)throw Error("No usable public source URL");
 return normalizeResearch({...local,citations:[c,...local.citations.filter(v=>v.id!==c.id||v.revision!==c.revision||v.locator!==c.locator)].slice(0,MAX_CITATIONS)});
}
export function decodeResearch(text){
 if(typeof text!=="string"||text.length>1000000)throw Error("Research file too large");
 const v=JSON.parse(text);if(!["backyard-research-v1","nexus-research-v2","nexus-research-v3","nexus-research-v4"].includes(v?.format)||!Array.isArray(v.pins)||typeof v.notes!=="string")throw Error("Unrecognized research file");
 return normalizeResearch(v);
}
export function citationText(c){return [c.credit,c.title,c.context,c.revision?"Revision/edition: "+c.revision:"",c.locator?"Locator: "+c.locator:"",c.url,c.retrieved?"Retrieved "+c.retrieved:"",c.license].filter(Boolean).join(". ")}
