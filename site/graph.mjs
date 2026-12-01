// Read-only projection of canonical records plus ephemeral provider neighborhoods.
import {parseExternal,retrievedExcerpt} from "./providers.mjs";
import {privateRelation} from "./research.mjs";
import {isLocalId,LOCAL_LIMIT,publishedFormat} from "./resources.mjs";
import {derivedKind} from "./derived-content.mjs";
import {lexicalCandidates,exactReferences,SECTION_LIMIT,SECTION_CHARS,canIndex,createSectionIndex} from "./content.mjs";
export const TYPES={
 work:{label:"Work",color:"#a79aff",icon:"orbit"},version:{label:"Version",color:"#a79aff",icon:"history"},
 author:{label:"Author",color:"#efa0cf",icon:"user"},topic:{label:"Discovery key",color:"#66cef9",icon:"network"},
 concept:{label:"Definition",color:"#66cef9",icon:"brain"},claim:{label:"Claim",color:"#f5bf69",icon:"claim"},
 material:{label:"Material",color:"#c1a8ff",icon:"file"},source:{label:"Source",color:"#54e6cf",icon:"file"},external:{label:"External knowledge",color:"#93b2ff",icon:"globe"}, "local-folder":{label:"Private folder",color:"#e8b866",icon:"folder"},"local-file":{label:"Private file",color:"#c1a8ff",icon:"file"},"local-section":{label:"Private section",color:"#78c9bd",icon:"note"},"local-remote":{label:"Private account resource",color:"#efa0cf",icon:"file"}
};
export const REL={
 contains:{color:"#7186a8",label:"Contains",origin:"structural"},
 authored:{color:"#ba86b0",label:"Authored by",origin:"structural"},
 membership:{color:"#7794bb",label:"Shared discovery key",origin:"discovered"},
 supersedes:{color:"#a79aff",label:"Supersedes",origin:"structural"},
 supports:{color:"#54e6cf",label:"Supports"},contradicts:{color:"#f07889",label:"Contradicts"},
 extends:{color:"#ae95ff",label:"Extends"},"depends-on":{color:"#e8b866",label:"Depends on"},
 references:{color:"#65c8ef",label:"References"},"potential-equivalence":{color:"#a6aebf",label:"Potential equivalence"},
 related:{color:"#a6aebf",label:"Related"},constrains:{color:"#f5bf69",label:"Constrains"},citation:{color:"#54e6cf",label:"Cites source",origin:"structural"},"external-link":{color:"#93b2ff",label:"Provider relationship",origin:"external"},"private-proposal":{color:"#e6a5ff",label:"Private proposal",origin:"private"},"local-contains":{color:"#e8b866",label:"Local containment",origin:"local"},"local-reference":{color:"#78c9bd",label:"Exact reference mention",origin:"local"},"local-shared":{color:"#a6aebf",label:"Shared document content",origin:"local"}
};
export const LENSES={
 Explorer:[],Research:["work","version","topic","concept","claim","material","source","external"],Learning:["topic","concept","claim","material","source","external"],
 Historical:["work","version","topic","concept","claim"],Authors:["author","work","version"],Materials:["work","version","material","source","local-folder","local-file","local-section","local-remote"]
};
export const LIMIT=100;
const labelKey=k=>k.split(":").at(-1).replaceAll("-"," ");
export const workId=id=>"work:"+id;
export const authorId=id=>"author:"+id;
export const topicId=k=>"key:"+k;
export const sourceId=id=>"source:"+id;
export const assetId=(id,file)=>"asset:"+id+":"+file;
export const assetURL=(id,file)=>"publications/"+encodeURIComponent(id)+"/"+encodeURIComponent(file);
export const materialKind=f=>publishedFormat(f).format;
export function makeGraph(data){
 const nodes=new Map(),edges=new Map(),adj=new Map(),byWork=new Map(),current=new Set(data.current),retrievals=new Map();
 const node=(n)=>{if(!nodes.has(n.id)){nodes.set(n.id,n);adj.set(n.id,[])}return nodes.get(n.id)};
 const edge=(from,to,type,details={})=>{
  if(!nodes.has(from)||!nodes.has(to))throw Error("Unresolved graph endpoint: "+from+" / "+to);
  const id=details.origin==="private"?JSON.stringify(["private",details.statementId]):JSON.stringify([from,to,type,details.source||"",details.attribution||"",details.status||"",details.predicate||"",details.statementId||""]);
  if(edges.has(id))return;
  const e={id,from,to,type,origin:REL[type]?.origin||"explicit",...details};edges.set(id,e);adj.get(from).push(e);if(from!==to)adj.get(to).push(e);
 };
 const records=Object.values(data.records).sort((a,b)=>a.id.localeCompare(b.id));
 for(const s of Object.values(data.sources||{}))node({id:sourceId(s.id),type:"source",label:s.title,description:s.credit+" · "+s.edition,source:s,versions:[]});
 for(const r of records){if(!byWork.has(r.work_id))byWork.set(r.work_id,[]);byWork.get(r.work_id).push(r)}
 for(const [id,versions] of byWork){
  const tip=versions.find(v=>current.has(v.id));if(!tip)throw Error("No current version for "+id);
  const prefix=tip.title.split(" — ")[0];
  const title=versions.length>1&&versions.every(v=>v.title===prefix||v.title.startsWith(prefix+" — "))?prefix:tip.title;
  node({id:workId(id),type:"work",label:title,description:tip.summary,category:tip.category,collection:tip.collection||"submission",work:id,record:tip,versions:versions.map(v=>v.id)});
 }
 for(const r of records){
  const common={record:r,version:r.id,category:r.category,collection:r.collection||"submission",work:r.work_id};
  node({id:r.id,type:"version",label:r.title,description:r.summary,...common});
  edge(workId(r.work_id),r.id,"contains");
  for(const a of r.authors){
   const n=node({id:authorId(a.id),type:"author",label:a.name,description:"Publication credits",names:[],versions:[]});
   if(!n.names.includes(a.name))n.names.push(a.name);if(!n.versions.includes(r.id))n.versions.push(r.id);
   edge(r.id,n.id,"authored");
  }
  for(const c of r.concepts){
   const n=node({id:topicId(c.key),type:"topic",label:labelKey(c.key),description:"Shared discovery key; not semantic equivalence.",key:c.key,versions:[]});
   if(!n.versions.includes(r.id))n.versions.push(r.id);
   const id=r.id+"#"+c.id;
   node({id,type:"concept",label:c.term,description:c.definition,source:c.source,key:c.key,...common,item:c});
   edge(r.id,id,"contains");edge(id,n.id,"membership",{source:"Shared key: "+c.key});
  }
  const assessments=new Map((r.assessments||[]).map(a=>[a.target,a]));
  for(const c of r.claims){const id=r.id+"#"+c.id;node({id,type:"claim",label:c.text,description:c.text,source:c.source,kind:c.kind,assessment:assessments.get(id),...common,item:c});edge(r.id,id,"contains")}
  for(const a of r.assets){const id=assetId(r.id,a.file);node({id,type:"material",label:a.label,description:a.rights,format:materialKind(a.file),url:assetURL(r.id,a.file),...common,item:a});edge(r.id,id,"contains")}
 }
 for(const r of records){
  if(r.supersedes)edge(r.id,r.supersedes,"supersedes");
  for(const e of r.relations)edge(e.from,e.target,e.type,{source:e.source,status:e.status,attribution:e.attribution,origin:"explicit"});
  for(const c of r.citations||[]){const s=nodes.get(sourceId(c.source_id));if(!s)throw Error("Missing source "+c.source_id);if(!s.versions.includes(r.id))s.versions.push(r.id);edge(c.target,s.id,"citation",{source:c.locator,attribution:s.source.credit})}
 }
 const index=new Map(),sectionIndex=createSectionIndex();
 const reindex=n=>index.set(n.id,[n.label,n.description,n.key,n.kind,n.format,n.category,n.provider,n.scope,typeof n.source==="string"?n.source:n.source?.credit,n.assessment?.assessment,n.assessment?.scope,n.record?.title,n.type==="local-section"?n.text:null,retrievedExcerpt(n)?.text,...(n.record?.authors||[]).map(a=>a.name)].filter(Boolean).join(" ").toLowerCase());
 for(const n of nodes.values())reindex(n);
 // Coverage describes the last successful explicit expansion, not all information at the source.
 function providerCoverage(id){
  const n=nodes.get(id);if(!n?.external)return null;
  if(n.provider==="web-link")return {state:"link-only"};
  const last=retrievals.get(id);
  return last?{...last}:{state:"not-expanded"};
 }
 function ingest(batch){
  const incoming=new Map();
  for(const n of batch.nodes||[]){const p=parseExternal(n.id);if(!p||n.type!=="external"||p.provider!==n.provider||p.key!==n.key)throw Error("Invalid external node");incoming.set(n.id,n)}
  const newCount=[...incoming.keys()].filter(id=>!nodes.has(id)).length;
  if([...nodes.values()].filter(n=>n.external).length+newCount>500)throw Error("Session external-node limit reached. Reload to start a new discovery session.");
  const links=batch.edges||[];
  for(const e of links)if(e.type!=="external-link"||e.origin!=="external"||!parseExternal(e.from)||!parseExternal(e.to)||!e.source||!e.predicate||![e.from,e.to].every(id=>nodes.has(id)||incoming.has(id)))throw Error("Invalid external relationship");
  const replaced=batch.root&&incoming.has(batch.root)?[...edges.values()].filter(e=>e.origin==="external"&&e.from===batch.root):[];
  if([...edges.values()].filter(e=>e.origin==="external").length-replaced.length+links.length>2000)throw Error("Session relationship limit reached.");
  for(const e of replaced){edges.delete(e.id);for(const id of new Set([e.from,e.to]))adj.set(id,adj.get(id).filter(v=>v.id!==e.id))}
  // A lightweight neighbor stub must not overwrite previously fetched details.
  for(const n of incoming.values()){const old=nodes.get(n.id);if(!old)node(n);else if(n.properties||!old.properties)Object.assign(old,n,{description:n.description||old.description,revision:n.revision||old.revision});reindex(nodes.get(n.id))}
  for(const e of links){const {from,to,type,...details}=e;edge(from,to,type,details)}
  if(batch.root&&incoming.has(batch.root)&&typeof batch.truncated==="boolean"&&incoming.get(batch.root).provider!=="web-link"){
   const root=incoming.get(batch.root);
   retrievals.set(batch.root,{state:batch.truncated?"provider-partial":"bounded-result",returnedLinks:links.filter(e=>e.from===batch.root||e.to===batch.root).length,revision:String(root.revision||""),retrieved:typeof root.retrieved==="string"?root.retrieved:""});
  }
  setPrivateRelations(proposals);
 }
 function ingestLocal(batch){
  const incoming=new Map((batch.nodes||[]).map(n=>[n.id,n]));
  if(incoming.size!==batch.nodes.length||!incoming.has(batch.root)||[...incoming.values()].some(n=>!isLocalId(n.id)||n.collectionId!==batch.collection||!n.id.startsWith("local:"+batch.collection+":")||!n.local||n.collection!=="local"||!["local-folder","local-file","local-remote"].includes(n.type)||nodes.has(n.id)))throw Error("Invalid local resource collection");
  if([...nodes.values()].filter(n=>n.local).length+incoming.size>LOCAL_LIMIT)throw Error("Session local resource limit reached. Remove a collection first.");
  for(const e of batch.edges||[])if(e.type!=="local-contains"||e.origin!=="local"||incoming.get(e.from)?.type!=="local-folder"||!incoming.has(e.to)||e.from===e.to)throw Error("Invalid local containment");
  for(const n of incoming.values()){node(n);reindex(n)}
  for(const e of batch.edges){const {from,to,type,...details}=e;edge(from,to,type,details)}
 }
 function ingestSections(fileId,result){
  const file=nodes.get(fileId);
  const generated=!!result.derivedKind;
  if(generated?(!derivedKind(file)||derivedKind(file)!==result.derivedKind||result.derivedEngine!==(result.derivedKind==="ocr"?"tesseract":"whisper.cpp")):!canIndex(file))throw Error("Local text resource unavailable");
  if(file.contentIndexed&&(!generated||graphSections(fileId).length))return graphSections(fileId);
  const items=result.sections;
  if(!Array.isArray(items)||items.length>SECTION_LIMIT||items.some(s=>typeof s.text!=="string"||s.text.length>SECTION_CHARS||!Number.isSafeInteger(s.start)||!Number.isSafeInteger(s.end)||s.end-s.start!==s.text.length))throw Error("Invalid section projection");
  const count=[...nodes.values()].filter(n=>n.local).length;
  if(count+items.length>LOCAL_LIMIT)throw Error("Session resource limit reached; remove a collection first.");
  // A reserved numeric range separates derived sections from original file/folder IDs.
  const base=1000+Number(fileId.split(":").at(-1))*SECTION_LIMIT;
  const created=items.map((s,i)=>({id:"local:"+file.collectionId+":"+(base+i),type:"local-section",local:true,collection:"local",collectionId:file.collectionId,visibility:"session-private",parent:fileId,label:s.label,description:s.locator|| (s.page?"PDF page "+s.page:s.part?"Office part "+s.part+" · extracted lines "+s.startLine+"–"+s.endLine:"Lines "+s.startLine+"–"+s.endLine),source:(s.locator?s.locator+" · ":s.page?"Page "+s.page+" extracted text: ":s.part?s.part+" extracted text: ":"")+"Decoded UTF-16 offsets "+s.start+"–"+s.end+" (end exclusive)",page:s.page||null,part:s.part||null,derivedEngine:generated?result.derivedEngine:null,text:s.text,start:s.start,end:s.end,startLine:s.startLine,endLine:s.endLine,references:s.references,capabilities:["inspect","expand","drilldown"]}));
  if(created.some(n=>nodes.has(n.id)))throw Error("Section identity collision");
  for(const n of created){node(n);reindex(n);sectionIndex.add(n);edge(fileId,n.id,"local-contains",{origin:"local",source:n.source,attribution:generated?"Unreviewed "+result.derivedEngine+" output":"Local text extraction",predicate:"Contains text section"})}
  file.contentIndexed=true;file.contentTruncated=!!result.truncated;file.contentBytes=result.bytes;file.extractedChars=result.extractedChars;file.contentPages=result.pages;file.derivedEngine=generated?result.derivedEngine:null;
  return created;
 }
 function graphSections(fileId){return (adj.get(fileId)||[]).filter(e=>e.from===fileId&&nodes.get(e.to)?.type==="local-section").map(e=>nodes.get(e.to))}
 function contentMatches(id){
  const n=nodes.get(id);if(n?.type!=="local-section")return {references:[],terms:[],documents:[]};
  return {references:exactReferences(n,nodes.values()),terms:lexicalCandidates(n,nodes.values()),documents:sectionIndex.related(id)};
 }
 function linkContentReferences(id){
  const n=nodes.get(id);if(n?.type!=="local-section")throw Error("Section unavailable");
  const {references}=contentMatches(id);
  for(const match of references)edge(id,match.id,"local-reference",{origin:"local",predicate:"Mentions exact source locator",source:"Literal reference at decoded offset "+(n.start+match.offset),attribution:"Local literal matching",status:"mention only"});
  return references.length;
 }
 function linkSharedContent(id,target){
  const match=sectionIndex.related(id).find(v=>v.id===target);if(!match)throw Error("No current shared-content candidate");
  const [from,to]=[id,target].sort();
  const reason=[match.refs.length?"Shared reference locators: "+match.refs.join(", "):"",match.terms.length?"Shared terms: "+match.terms.join(", "):""].filter(Boolean).join("; ");
  if(!adj.get(from).some(e=>e.type==="local-shared"&&e.to===to))edge(from,to,"local-shared",{origin:"local",predicate:"Shared content candidate",source:reason,attribution:"User-selected local lexical match",status:"association only"});
 }
 function removeLocal(collection){
  const ids=new Set([...nodes.values()].filter(n=>n.local&&n.collectionId===collection).map(n=>n.id));
  for(const e of [...edges.values()])if(ids.has(e.from)||ids.has(e.to)){edges.delete(e.id);for(const id of new Set([e.from,e.to]))adj.set(id,adj.get(id).filter(v=>v.id!==e.id))}
  for(const id of ids){sectionIndex.remove(id);nodes.delete(id);adj.delete(id);index.delete(id)}
 }
 let proposals=[];
 function setPrivateRelations(values){
  proposals=(Array.isArray(values)?values:[]).slice(0,100).map(privateRelation).filter(Boolean);
  for(const e of [...edges.values()])if(e.origin==="private"){edges.delete(e.id);for(const id of new Set([e.from,e.to]))adj.set(id,adj.get(id).filter(v=>v.id!==e.id))}
  for(const p of proposals)if(nodes.has(p.from)&&nodes.has(p.to))edge(p.from,p.to,"private-proposal",{origin:"private",predicate:p.predicate,source:p.reason,attribution:p.attribution||"Private research workspace",status:"unreviewed proposal",statementId:p.id,privateId:p.id,evidence:p.evidence||[]});
 }
 const inScope=(id,historical=true)=>{
  const n=nodes.get(id);if(!n)return false;if(historical)return true;
  return n.version?current.has(n.version):n.versions?n.versions.some(v=>current.has(v)):true;
 };
 const matches=(n,f={})=>{
  if(!inScope(n.id,f.historical!==false))return false;
  if(f.type&&n.type!==f.type)return false;
  if(f.collection){const collections=n.versions?n.versions.filter(v=>f.historical!==false||current.has(v)).map(v=>data.records[v]?.collection||"submission"):[n.collection||"submission"];if(!collections.includes(f.collection))return false}
  if(f.category){const categories=n.versions?n.versions.filter(v=>f.historical!==false||current.has(v)).map(v=>data.records[v]?.category):[n.category];if(!categories.includes(f.category))return false}
  const types=LENSES[f.lens]||[];if(types.length&&!types.includes(n.type))return false;
  return String(f.query||"").toLowerCase().trim().split(/\s+/).every(t=>index.get(n.id).includes(t));
 };
 const search=f=>[...nodes.values()].filter(n=>matches(n,f)).sort((a,b)=>{
  const q=String(f.query||"").trim().toLowerCase();
  return Number(b.label.toLowerCase().includes(q))-Number(a.label.toLowerCase().includes(q))||a.label.localeCompare(b.label)||a.id.localeCompare(b.id)
 });
 const other=(e,id)=>e.from===id?e.to:e.from;
 const neighbors=(id,f={})=>(adj.get(id)||[]).filter(e=>!f.origin||e.origin===f.origin).map(e=>({edge:e,node:nodes.get(other(e,id))})).filter(v=>matches(v.node,f));
 const neighborhood=(roots,{depth=1,limit=LIMIT,historical=true,origin=""}={})=>{
  const seen=new Set(),queue=[];
  for(const id of roots)if(inScope(id,historical)&&seen.size<limit&&!seen.has(id)){seen.add(id);queue.push([id,0])}
  for(let i=0;i<queue.length&&seen.size<limit;i++){
   const [id,d]=queue[i];if(d>=depth)continue;
   for(const {node:n} of neighbors(id,{historical,origin}))if(!seen.has(n.id)&&seen.size<limit){seen.add(n.id);queue.push([n.id,d+1])}
  }
  return [...seen];
 };
 const induced=(ids,origin="")=>{
  const visible=new Set(ids),found=new Map();
  for(const id of visible)for(const e of adj.get(id)||[])if(visible.has(e.from)&&visible.has(e.to)&&(!origin||e.origin===origin))found.set(e.id,e);
  return [...found.values()];
 };
 const versions=id=>{
  const list=byWork.get(id)||[];let v=list.find(r=>current.has(r.id));const result=[];
  while(v){result.push(v);v=v.supersedes?data.records[v.supersedes]:null}
  return result;
 };
 const path=(from,to,{historical=true,origin="",max=5000}={})=>{
  if(!inScope(from,historical)||!inScope(to,historical))return null;
  const prev=new Map([[from,null]]),q=[from];
  for(let i=0;i<q.length&&i<max;i++){
   const id=q[i];if(id===to){const p=[];for(let v=to;v!==null;v=prev.get(v))p.unshift(v);return p}
   for(const {node:n} of neighbors(id,{historical,origin}))if(!prev.has(n.id)&&prev.size<max){prev.set(n.id,id);q.push(n.id)}
  }
  return null;
 };
 return {nodes,edges,adj,current,byWork,search,matches,inScope,neighbors,neighborhood,induced,versions,path,providerCoverage,ingest,ingestLocal,ingestSections,graphSections,contentMatches,linkContentReferences,linkSharedContent,removeLocal,setPrivateRelations};
}
// Stable radial rings around the focus; bounded graph, no physics loop.
export function layout(ids,focus){
 const ordered=[...new Set(ids)];if(ordered.includes(focus)){ordered.splice(ordered.indexOf(focus),1);ordered.unshift(focus)}
 const points=new Map();if(!ordered.length)return points;
 points.set(ordered[0],{x:0,y:0});let index=1,ring=1;
 while(index<ordered.length){const count=Math.min(ordered.length-index,ring*8),radius=ring*190;
  for(let j=0;j<count;j++){const a=j*Math.PI*2/count-Math.PI/2;points.set(ordered[index++],{x:Math.cos(a)*radius,y:Math.sin(a)*radius})}
  ring++;
 }return points;
}

// Resolve transient preview independently of committed expansion anchors.
// A shared neighbor remains visible if any remaining anchor, root, or pin retains it.
export function branchView(graph,{roots=[],expanded=[],pins=[],focus=null,preview=null,trail=[],historical=true,origin="",allowed=null,limit=LIMIT}={}){
 const valid=id=>graph.inScope(id,historical)&&(!allowed||allowed.has(id));
 const unique=ids=>[...new Set(ids.filter(valid))];
 const anchors=unique(expanded).reverse();
 const near=id=>graph.neighbors(id,{historical,origin}).map(v=>v.node.id).filter(valid);
 const committed=unique([focus,...pins,...anchors,...anchors.flatMap(near),...roots]).slice(0,limit);
 const direct=valid(preview)?unique([preview,...near(preview)]):[];
 const visited=unique(trail).reverse();
 const trailNodes=visited.flatMap(id=>[id,...near(id)]);
 const visible=direct.length?unique([focus,preview,...pins,...direct,...committed,...trailNodes]).slice(0,limit):committed;
 const base=new Set(committed),highlight=new Set(direct);
 return {committed,visible,added:visible.filter(id=>!base.has(id)),highlight,anchors};
}
// Retain every existing coordinate during preview; place only new neighbors in local rings.
export function previewLayout(committed,visible,focus,preview,previous=[],graph=null){
 const prior=new Map(previous.filter(([id,p])=>visible.includes(id)&&p&&Number.isFinite(p.x)&&Number.isFinite(p.y)));
 const base=layout(committed,focus),out=prior.size?prior:new Map([...base].filter(([id])=>visible.includes(id)));
 for(const id of visible){
  const adjacent=graph?.neighbors(id).map(v=>v.node.id).find(v=>out.has(v));
  const center=out.get(preview)||out.get(adjacent)||out.get(focus)||base.get(focus)||{x:0,y:0};
  if(out.has(id))continue;
  let found=null;
  for(let ring=1;ring<=20&&!found;ring++){
   const radius=ring*155,slots=ring*8;
   for(let j=0;j<slots;j++){
    const a=j*2*Math.PI/slots-Math.PI/2,p={x:center.x+radius*Math.cos(a),y:center.y+radius*Math.sin(a)};
    if([...out.values()].every(v=>Math.hypot(v.x-p.x,v.y-p.y)>=125)){found=p;break}
   }
  }
  out.set(id,found||{x:center.x+out.size*155,y:center.y});
 }
 return out;
}

 // Explicit layout only; ordinary preview always retains existing coordinates.
export function groupedLayout(ids,graph){
 const groups=new Map();
 for(const id of ids){const n=graph.nodes.get(id);if(!n)continue;const key=n.type==="external"?"provider:"+n.provider:n.type;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(id)}
 const points=new Map();let y=0;
 for(const [key,items] of [...groups].sort(([a],[b])=>a.localeCompare(b))){
  const columns=Math.min(5,Math.max(1,Math.ceil(Math.sqrt(items.length))));
  for(let i=0;i<items.length;i++)points.set(items[i],{x:(i%columns-(columns-1)/2)*205,y:y+Math.floor(i/columns)*135});
  y+=Math.ceil(items.length/columns)*135+100;
 }
 return points;
}

 // A drilldown is a graph projection, not a second catalog or a new node kind.
export const relationGroup=e=>JSON.stringify([e.origin,e.type,e.predicate||""]);
export function drillMembers(graph,scope,{historical=true,origin="",limit=LIMIT}={}){
 if(!scope||!graph.inScope(scope.root,historical))return [];
 const ids=new Set([scope.root]);
 for(const {edge,node} of graph.neighbors(scope.root,{historical,origin})){
  if(scope.group&&relationGroup(edge)!==scope.group)continue;
  if(scope.direction==="outgoing"&&edge.from!==scope.root)continue;
  if(ids.size>=limit)break;ids.add(node.id);
 }
 return [...ids];
}

export function directionalNode(positions,origin,direction){
 const p=positions.get(origin),axes={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},axis=Object.hasOwn(axes,direction)?axes[direction]:null;
 if(!p||!axis||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
 let best=null,score=Infinity;
 for(const [id,q] of positions){if(id===origin||!Number.isFinite(q.x)||!Number.isFinite(q.y))continue;
  const dx=q.x-p.x,dy=q.y-p.y,forward=dx*axis[0]+dy*axis[1],distance=Math.hypot(dx,dy);
  if(forward<=0||!distance)continue;
  const cost=distance*(1+2*(1-forward/distance));
  if(cost<score||(cost===score&&(best===null||id<best))){best=id;score=cost}
 }return best
}
// Preserve zoom while bringing the node and its label inside the camera.
export function revealPoint(camera,p){
 const [x,y,w,h]=camera,mx=Math.min(65,w/3),my=Math.min(70,h/3);
 return [Math.min(Math.max(x,p.x-w+mx),p.x-mx),Math.min(Math.max(y,p.y-h+my),p.y-my),w,h]
}
