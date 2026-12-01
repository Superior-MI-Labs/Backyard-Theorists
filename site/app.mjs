import {derivedKind,readDerived} from "./derived-content.mjs";
import {CONTENT_BYTES,canIndex,extractContent,contentBudget,officeKind,transcriptKind} from "./content.mjs";
import {listReferences,rememberFile,verifyReference,reopenHandle,forgetReference,supportsHandles} from "./file-references.mjs";
import {localCollection,previewBlob,isLocalId,hasLocalState,LOCAL_LIMIT,resourceViewer,thumbnailEligible,thumbnailTargets,resourcePresentation,selectedTextCollection} from "./resources.mjs";
import {can,canNavigate,NAVIGATION} from "./capabilities.mjs";
import {publicNode,privateScope,searchCandidates,discoveryParameters,discoveryCollection,createCommands} from "./commands.mjs";
import {accountAction} from "./live-account.mjs";
import {createSemanticIndex} from "./semantic.mjs";
import {localEmbeddingModel,HOSTED_MODELS,analyzeImage} from "./models.mjs";
import {MODES} from "./investigation-modes.mjs";
import {investigate,deterministicModel,ollamaModel,ollamaEnabled,hostedModel,navigationAvailable,inspectionCurrent,inspectedSnapshots,findingSourcesCurrent,relationshipDraftCurrent,publicInvestigationSelection,contextualInvestigationIdeas,contextualPreparation} from "./investigation.mjs";
import {connectorImportEnabled,readSnapshot} from "./connector-snapshot.mjs";
import {providerOperations,PROVIDERS,parseExternal,searchProvider,expandProvider,providerSource,resolvePublicUrl,youtubeEmbed} from "./providers.mjs";
import {normalizeResearch,canvasState,saveCanvas,addCitation,decodeResearch,citationText,missingExternal,putRelation,PRIVATE_PREDICATES,addFinding} from "./research.mjs";
import {makeGraph,branchView,previewLayout,layout,groupedLayout,relationGroup,drillMembers,TYPES,REL,LENSES,LIMIT,workId,authorId,topicId,assetId,directionalNode,revealPoint} from "./graph.mjs";
const $=id=>document.getElementById(id);
const NS="http://www.w3.org/2000/svg";
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const svg=(tag,attrs={},text)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n};
const ICONS={
 repository:"M5 3h14v18H5z M8 3v18 M11 7h5 M11 11h5",code:"M5 2h10l4 4v16H5z M15 2v5h4 M10 11l-2 3 2 3 M14 11l2 3-2 3",folder:"M3 5h7l3 3h8v13H3z",film:"M3 3h18v18H3z M7 3v18 M17 3v18 M3 8h4 M3 16h4 M17 8h4 M17 16h4",audio:"M9 18V5l11-2v13 M9 18a3 3 0 1 1-3-3h3 M20 16a3 3 0 1 1-3-3h3",
 globe:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M2 12h20 M12 2c-7 6-7 14 0 20 M12 2c7 6 7 14 0 20",
 orbit:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M4 17L20 7 M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
 history:"M3 11a9 9 0 1 1 3 7 M3 5v6h6 M12 7v5l4 2",
 user:"M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21v-2a8 8 0 0 1 16 0v2",
 network:"M12 12L4 5m8 7 8-7m-8 7 0 8 M4 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M20 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M12 17a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
 brain:"M12 5c-2-4-7-2-7 2-4 0-4 6-1 7-2 4 3 8 7 4h1 M12 5c2-4 7-2 7 2 4 0 4 6 1 7 2 4-3 8-7 4h-1V5 M5 7l3 2 M19 7l-3 2 M4 14l4-1 M20 14l-4-1",
 claim:"M4 3h16v13H9l-5 5z M8 7h8 M8 11h6",
 file:"M5 2h10l4 4v16H5z M15 2v5h4 M8 12h8 M8 16h8",
 image:"M3 4h18v16H3z M6 16l5-6 4 4 2-2 4 5 M15 8h.1",
 table:"M3 4h18v16H3z M3 9h18 M3 14h18 M9 4v16 M15 4v16",
 note:"M4 3h16v18H4z M8 8h8 M8 12h8 M8 16h6",
 measurement:"M3 19a9 9 0 1 1 18 0z M12 14l4-5 M6 16h1 M12 7v1 M18 16h-1"
};
function icon(kind,color){const n=svg("svg",{viewBox:"0 0 24 24",class:"glyph","aria-hidden":"true"});if(color)n.style.color=color;n.append(svg("path",{d:ICONS[kind]||ICONS.file}));return n}
const appearance=n=>n.type==="claim"&&n.assessment?.assessment==="reference-value"?{label:"Reference value",color:"#54e6cf",icon:"measurement"}:n.type==="claim"&&n.assessment?.assessment==="defined-exact"?{label:"Exact definition",color:"#54e6cf",icon:"measurement"}:n.external&&resourcePresentation(n)?{...TYPES[n.type],...resourcePresentation(n)}:TYPES[n.type];
function nodeIcon(n){return resourcePresentation(n)?.icon||appearance(n).icon}
const button=(text,action,cls)=>{const b=el("button",text,cls);b.type="button";b.onclick=action;return b};
const anchor=(text,url,cls)=>{const a=el("a",text,cls);a.href=url;return a};
const note=t=>el("p",t,"notice");
const heading=t=>el("h2",t);
const sub=t=>el("div",t,"section-title");
const compact=(s,n=34)=>s.length>n?s.slice(0,n-1)+"…":s;
const clone=x=>JSON.parse(JSON.stringify(x));
const storageKey="backyard-nexus-workspace-v1";
let local=normalizeResearch({}),data,graph,state,step=0,maxStep=0,lastHash="",renderEpoch=0,lastNodeClick=null;
const localSets=new Map(),previewURLs=new Set(),indexBusy=new Set(),privateHistory=new Map();
let privateHistoryId=0;
let visionController=null;
let releaseQuickPreview=()=>{},disposeGraphPreview=()=>{},disposeThumbnails=()=>{},showThumbnails=true;
function releasePreviews(){disposeThumbnails();disposeGraphPreview();releaseQuickPreview();visionController?.abort();for(const url of previewURLs)URL.revokeObjectURL(url);previewURLs.clear()}
function localHandle(n){return localSets.get(n.collectionId)?.handles.get(n.id)}
function localPreviewURL(n){const url=URL.createObjectURL(previewBlob(localHandle(n),n));previewURLs.add(url);return url}
function downloadLocal(n){const f=localHandle(n);if(!f)return;const url=URL.createObjectURL(f.slice(0,f.size,"application/octet-stream")),a=anchor("Download",url);a.download=n.label;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
let discovery={query:"",providers:["wikidata","wikipedia","dnd5e"],results:[],busy:false,epoch:0,controller:null,executedQuery:"",status:""},graphOperation=null,menu=null,externalBusy=new Set();
try{local=normalizeResearch(JSON.parse(localStorage.getItem(storageKey)||"null"))}catch{}
function saveLocal(){try{localStorage.setItem(storageKey,JSON.stringify(local));return true}catch{return false}}
const operationSnapshots=new Map();let operationSerial=0;
function retainOperation(snapshot){
 const id="operation-"+(++operationSerial);operationSnapshots.set(id,snapshot);
 while(operationSnapshots.size>8)operationSnapshots.delete(operationSnapshots.keys().next().value);
 return id;
}
const operationViews={
 search:{label:"Public search",name:"Search operation",membership:"Search membership · not evidence",title:s=>s.query},
 compare:{label:"Resource comparison",name:"Compare operation",membership:"Comparison inputs · not evidence",title:()=>"Compare two resources"},
 finding:{label:"Unreviewed finding",name:"Finding operation",membership:"Cited by finding · not verified evidence",title:()=>"Investigation finding"}
};
function comparisonPair(ids){
 return Array.isArray(ids)&&ids.length===2&&ids[0]!==ids[1]&&ids.every(id=>publicNode(graph.nodes.get(id)));
}
function startComparison(ids){
 if(!comparisonPair(ids))return;
 try{
  createCommands(graph).execute("nexus_compare",{left:ids[0],right:ids[1]});
  cancelDiscovery();graphOperation="compare";
  const id=retainOperation({kind:"compare",ids:[...ids]});
  change({resultCollection:id,camera:null,preview:null,trail:[],spotlight:false,edge:null});
  $("graph-discovery-operation")?.querySelector("button")?.focus({preventScroll:true});
 }catch(e){$("status").textContent=e.message}
}
const defaults=()=>({resultCollection:null,view:"graph",focus:null,selected:null,edge:null,visible:[],expanded:[],preview:null,trail:[],positions:[],multi:[],hidden:[],hiddenEdges:[],spotlight:false,query:"",category:"",collection:"",type:"",origin:"",lens:"Explorer",historical:true,isolate:false,camera:null,compare:null,tab:null,scope:null,drillStack:[]});
const filters=()=>({query:state.query,category:state.category,collection:state.collection,type:state.type,lens:state.lens,historical:state.historical});
const nodes=ids=>ids.map(id=>graph.nodes.get(id)).filter(Boolean);
const selected=()=>graph.nodes.get(state.selected);
const activeEdge=()=>graph.edges.get(state.edge);
const rootIDs=()=>graph.search({type:"work",historical:state?.historical!==false}).map(n=>n.id).slice(0,LIMIT);
function initial(){
 const d=defaults(),roots=rootIDs();d.focus=roots.length===1?roots[0]:null;d.selected=d.focus;
 d.visible=graph.neighborhood(roots,{depth:1});
 if(d.focus){const tip=graph.nodes.get(d.focus).record.id;
  const near=graph.neighbors(tip).map(v=>v.node).filter(n=>n.type==="concept"||n.type==="author");
  const topics=near.flatMap(n=>graph.neighbors(n.id).map(v=>v.node).filter(v=>v.type==="topic"));
  d.visible=[...new Set([...d.visible,...near.map(n=>n.id),...topics.map(n=>n.id)])].slice(0,LIMIT);
 }return d
}
function hashFor(){
 if(state.view==="investigate")return "#investigate";
 if(state.view==="discover")return "#discover";
 if(state.view==="local"||((state.view==="detail"||state.view==="graph")&&(isLocalId(state.tab)||isLocalId(state.focus)||isLocalId(state.scope?.root))))return "#local";
 if(state.view==="submit"||state.view==="policy"||state.view==="notes")return "#"+state.view;
 if(state.view==="detail"&&state.tab){const n=graph.nodes.get(state.tab);if(n?.type==="version")return "#work/"+encodeURIComponent(n.id);return "#node/"+encodeURIComponent(state.tab)}
 if(state.view==="list"){if(state.collection==="foundation")return "#foundation";if(state.type==="work")return "#library"+(state.category?"/"+encodeURIComponent(state.category):"");if(state.type==="topic")return "#codex";if(state.type==="author")return "#authors";return "#results";}
 if(state.view==="compare"&&state.compare)return "#compare/"+encodeURIComponent(state.compare.type)+"/"+encodeURIComponent(state.compare.id);
 if(state.focus)return "#nexus/"+encodeURIComponent(state.focus);
 return "#nexus";
}
function store(replace){const hash=hashFor();lastHash=hash;
 let entry={nexus:true,state:clone(state),step};
 if(localSets.size||hasLocalState(state)){const key=replace&&history.state?.privateKey||"session-"+(++privateHistoryId);
 privateHistory.set(key,entry.state);while(privateHistory.size>120)privateHistory.delete(privateHistory.keys().next().value);
 entry={nexus:true,privateKey:key,step};}
 history[replace?"replaceState":"pushState"](entry,"",hash)
}
function historyView(entry){return entry?.privateKey?privateHistory.get(entry.privateKey):entry?.state}
function restore(v){const d=defaults();Object.assign(d,v||{});if(!operationSnapshots.has(d.resultCollection))d.resultCollection=null;d.visible=(Array.isArray(d.visible)?d.visible:[]).filter(id=>graph.nodes.has(id)).slice(0,LIMIT);d.expanded=(Array.isArray(d.expanded)?d.expanded:[]).filter(id=>graph.nodes.has(id)).slice(0,LIMIT);for(const k of ["focus","selected","tab","preview"])if(!graph.nodes.has(d[k]))d[k]=null;if(!graph.edges.has(d.edge))d.edge=null;for(const k of ["multi","hidden"])d[k]=(Array.isArray(d[k])?d[k]:[]).filter(id=>graph.nodes.has(id)).slice(0,LIMIT);d.hiddenEdges=(Array.isArray(d.hiddenEdges)?d.hiddenEdges:[]).filter(id=>graph.edges.has(id)).slice(0,2000);d.trail=(Array.isArray(d.trail)?d.trail:[]).filter(id=>graph.nodes.has(id)).slice(-LIMIT);d.positions=(Array.isArray(d.positions)?d.positions:[]).filter(v=>Array.isArray(v)&&graph.nodes.has(v[0])&&v[1]&&Number.isFinite(v[1].x)&&Number.isFinite(v[1].y)).slice(0,LIMIT);const clean=canvasState(d);d.scope=clean.scope;d.drillStack=clean.drillStack;return d}
function fromHash(){
 const d=initial();let parts=location.hash.slice(1).split("/"),p=parts[0],arg;try{arg=decodeURIComponent(parts.slice(1).join("/"))}catch{return d}
 if(["submit","policy","notes","discover","local","investigate"].includes(p)){d.view=p;return d}
 if(p==="work"||p==="node"||(p==="nexus"&&arg)){
  const id=graph.nodes.has(arg)?arg:graph.nodes.has(workId(arg))?workId(arg):null;
  if(id){d.focus=id;d.selected=id;d.visible=[id];d.expanded=[id];if(p!=="nexus"){d.view="detail";d.tab=id}}
  else if(parseExternal(arg)){d.view="discover";discovery.recover=arg}
  return d
 }
 if(p==="compare"){
  let type,id;try{type=decodeURIComponent(parts[1]||"");id=decodeURIComponent(parts.slice(2).join("/"))}catch{return d}
  if((type==="topic"&&graph.nodes.get(id)?.type==="topic")||(type==="work"&&graph.byWork.has(id))){d.compare={type,id};d.view="compare";return d}
 }
 if(p==="results")d.view="list";
 if(p==="foundation"){d.view="list";d.type="work";d.collection="foundation"}
 if(p==="library"){d.type="work";d.category=arg||"";d.view="list"}
 if(p==="codex"){d.type="topic";d.view="list"}
 if(p==="authors"){d.type="author";d.view="list"}
 return d
}
function change(patch,{replace=false,partial=false}={}){
 closeMenu();if(Object.hasOwn(patch,"visible")&&!Object.hasOwn(patch,"resultCollection"))patch={...patch,resultCollection:null};state={...state,...patch};
 if(!replace){step++;maxStep=step}
 store(replace);if(partial){renderChrome();renderDetails();markSelection()}else render();
}
function navigate(id,{detail=false,expand=false}={}){
 const n=graph.nodes.get(id);if(!n)return;
 const historical=state.historical||!graph.inScope(id,false);
 const scope=state.scope&&drillMembers(graph,state.scope,{historical,origin:state.origin}).includes(id)?state.scope:null;
 const visible=expand?state.visible:[id];
 const expanded=expand?[...new Set([...state.expanded,...state.trail,id])].slice(-LIMIT):[id];
 lastNodeClick=null;
 change({resultCollection:expand?state.resultCollection:null,focus:id,selected:id,edge:null,visible,expanded,scope,drillStack:scope?state.drillStack:[],preview:null,trail:[],positions:expand?state.positions:[],spotlight:true,historical,isolate:false,camera:expand?state.camera:null,view:detail?"detail":"graph",tab:detail?id:state.tab})
}
function revealInspector(){if(matchMedia("(max-width:760px)").matches){$("app").classList.remove("no-inspector");$("app").classList.add("no-explorer")}}
function selectNode(id){if(!graph.nodes.has(id))return;revealInspector();
 if(state.view!=="graph"){change({selected:id,edge:null});return}
 if(state.preview===id&&!state.edge)return;
 const trail=state.preview&&state.preview!==id?[...new Set([...state.trail,state.preview])].slice(-LIMIT):state.trail;
 change({selected:id,edge:null,preview:id,trail,spotlight:true},{replace:true});
}
function clickNode(id,ev){
 if(ev.ctrlKey||ev.metaKey){lastNodeClick=null;toggleMulti(id);return}
 // Preview redraws SVG nodes; recognize the second click by stable ID and pointer position.
 const now=performance.now(),last=lastNodeClick;
 if(last&&last.id===id&&now-last.time<=450&&Math.hypot(ev.clientX-last.x,ev.clientY-last.y)<=12){
  lastNodeClick=null;navigate(id,{expand:true});return
 }
 lastNodeClick={id,time:now,x:ev.clientX,y:ev.clientY};selectNode(id)
}
function toggleMulti(id){const prior=state.multi.length?state.multi:state.selected&&state.selected!==id?[state.selected]:[];const multi=prior.includes(id)?prior.filter(v=>v!==id):[...prior,id];change({multi,selected:id,edge:null,preview:null,trail:[],spotlight:false},{replace:true})}
function clearPreview(){
 lastNodeClick=null;change({preview:null,trail:[],multi:[],spotlight:false,edge:null,selected:state.focus},{replace:true})
}
function collapse(id){
 if(!id||!state.expanded.includes(id))return;
 const expanded=state.expanded.filter(v=>v!==id),view=branchView(graph,{roots:state.visible,expanded,pins:local.pins,focus:state.focus,historical:state.historical,origin:state.origin});
 const selected=view.committed.includes(id)?id:state.focus;
 lastNodeClick=null;change({expanded,preview:null,trail:[],spotlight:false,edge:null,selected})
}
function selectEdge(id){if(!graph.edges.has(id))return;lastNodeClick=null;revealInspector();change({edge:id,selected:null},{replace:true,partial:true})}
function openDetail(id){if(!graph.nodes.has(id))return;change({view:"detail",tab:id,selected:id,edge:null})}
function navigateResource(kind,id){
 const n=graph.nodes.get(id);if(!canNavigate(n,kind))return false;
 switch(kind){
  case "focus":navigate(id);break;
  case "expand":navigate(id,{expand:true});break;
  case "inspect":openDetail(id);break;
  case "drilldown":drillResource(n);break;
  default:return false;
 }
 return true;
}
function doSearch(){
 const ids=graph.search(filters()).map(n=>n.id).slice(0,LIMIT);
 const expanded=graph.neighborhood(ids.slice(0,Math.min(ids.length,30)),{depth:1,historical:state.historical,origin:state.origin});
 change({view:"graph",scope:null,drillStack:[],focus:ids[0]||null,selected:ids[0]||null,edge:null,visible:[...new Set([...ids,...expanded])].slice(0,LIMIT),expanded:[],preview:null,trail:[],positions:[],spotlight:false,camera:null})
}
function reset(){lastNodeClick=null;if(graphOperation==="search")cancelDiscovery(false);graphOperation=null;const d=initial();change(d)}
function browseLibrary(type="work"){change({view:"list",type,query:"",category:"",collection:"",lens:"Explorer",isolate:false})}
function beginPublicInvestigation(){
 if(!investigation.controller){investigation.parentId=null;investigation.contextId=null;investigation.contextIds=[];investigation.error="";investigation.goal="";investigation.trace=[];investigation.result=null;investigation.saved=false;investigation.accepted=new Set()}
 change({view:"investigate"})
}
function focusSearch(){const q=$("search");q.focus();q.select()}
function graphGuidance(empty){
 const panel=el("section",null,"graph-guide");panel.setAttribute("aria-label",empty?"Search recovery":"Start exploring Nexus");
 const text=el("div",null,"guide-copy"),actions=el("div",null,"guide-actions");
 if(empty){
  text.append(el("h2","Nothing visible yet"),el("p","Try different search terms, reset the view, or explore a public information provider. Your current query is not sent to providers automatically."));
  actions.append(button("Change search",focusSearch),button("Reset view",reset),button("Explore public sources",()=>openDiscovery()));
 }else{
  text.append(el("h2","Where do you want to start?"),el("p","Choose a task, or select a node below to see how information connects."));
  actions.append(button("Find a topic",focusSearch),button("Ask a research question",beginPublicInvestigation),button("Explore my files",()=>change({view:"local"})),button("Browse published work",()=>browseLibrary()));
 }
 panel.append(text,actions);return panel
}
function pin(id){if(!id||isLocalId(id))return;local.pins=local.pins.includes(id)?local.pins.filter(v=>v!==id):[...local.pins,id].slice(-LIMIT);saveLocal();if(state.view==="graph")render();else{renderChrome();renderDetails();markSelection()}}
function showPinned(){const ids=local.pins.filter(id=>graph.inScope(id,state.historical));if(!ids.length){$("status").textContent="No pinned nodes in the current scope.";return}change({view:"graph",scope:null,drillStack:[],visible:graph.neighborhood(ids,{depth:1,historical:state.historical,origin:state.origin}),focus:ids[0],selected:ids[0],edge:null,expanded:[],preview:null,trail:[],positions:[],spotlight:false,isolate:false,camera:null})}
function pathPinned(){const ids=local.pins.filter(id=>graph.inScope(id,state.historical));if(ids.length!==2){$("status").textContent="Pin exactly two nodes in scope to find a shortest path.";return}const p=graph.path(...ids,{historical:state.historical,origin:state.origin});if(!p){$("status").textContent="No path in the selected scope (or traversal limit reached).";return}if(p.length>LIMIT){$("status").textContent="Path exceeds the graph display limit. Refine the scope.";return}change({view:"graph",scope:null,drillStack:[],visible:p,focus:p[0],selected:p[0],edge:null,expanded:[],preview:null,trail:[],positions:[],spotlight:false,isolate:false,camera:null});$("status").textContent="Shortest indexed path · "+(p.length-1)+" steps · association is not evidence"}
function markSelection(){
 const e=activeEdge(),center=state.spotlight?(state.preview||state.selected):null;
 const direct=new Set(center?[center,...graph.neighbors(center,{historical:state.historical,origin:state.origin}).map(v=>v.node.id)]:e?[e.from,e.to]:[]);
 document.querySelectorAll(".graph-node").forEach(g=>{
  const id=g.dataset.node;g.classList.toggle("selected",id===state.selected);g.classList.toggle("multi-selected",state.multi.includes(id));g.classList.toggle("focused",id===state.focus);
  g.classList.toggle("pinned",local.pins.includes(id));g.classList.toggle("context-muted",direct.size>0&&!direct.has(id));g.classList.toggle("context-active",direct.has(id))
 });
 document.querySelectorAll(".graph-edge").forEach(g=>{
  const link=graph.edges.get(g.dataset.edge),active=e?link?.id===e.id:center&&(link?.from===center||link?.to===center);
  g.classList.toggle("selected",g.dataset.edge===state.edge);g.classList.toggle("context-muted",!!(e||center)&&!active);g.classList.toggle("context-active",!!active)
 });
}
function nodeRow(n,action=()=>navigate(n.id),cls="node-link"){
 const b=button("",action,cls),t=el("span",null,"row-text");b.append(icon(nodeIcon(n),appearance(n).color));t.append(el("span",n.label,"label"),el("small",n.type==="material"?n.format:n.assessment?appearance(n).label:n.kind||appearance(n).label));b.append(t);b.title=n.label;return b
}
function field(name,options,value,action){
 const wrap=el("label",name,"field"),s=el("select");s.setAttribute("aria-label",name);
 for(const [v,t] of options){const o=el("option",t);o.value=v;s.append(o)}s.value=value;s.onchange=()=>action(s.value);wrap.append(s);return wrap
}
function check(name,checked,action){const l=el("label",null,"check"),i=el("input");i.type="checkbox";i.checked=checked;i.onchange=()=>action(i.checked);l.append(i,document.createTextNode(name));return l}
function filterChange(patch){lastNodeClick=null;change({preview:null,trail:[],spotlight:false,...patch,camera:null},{replace:false})}
function renderChrome(){
 const q=$("search");if(q.value!==state.query)q.value=state.query;
 $("back").disabled=step<=0;$("forward").disabled=step>=maxStep;
 const nav=$("nav");nav.replaceChildren();
 for(const [name,type,glyph] of [["Nexus","","network"],["Publications","work","orbit"],["Concepts","topic","brain"],["Claims","claim","claim"],["Authors","author","user"],["Materials","material","file"]]){
  const b=button("",()=>type?browseLibrary(type):reset());
  b.append(icon(glyph),document.createTextNode(name));b.setAttribute("aria-pressed",String(type?state.view==="list"&&state.type===type:state.view==="graph"));nav.append(b)
 }
 const foundation=button("",()=>change({view:"list",type:"work",collection:"foundation",query:"",category:"",lens:"Explorer",isolate:false}));foundation.append(icon("network","#54e6cf"),document.createTextNode("Knowledge Foundation"));foundation.setAttribute("aria-pressed",String(state.view==="list"&&state.collection==="foundation"));nav.append(foundation);
 const discover=button("",()=>openDiscovery());discover.append(icon("globe","#93b2ff"),document.createTextNode("Discover external knowledge"));discover.setAttribute("aria-pressed",String(state.view==="discover"));nav.append(discover);
 const files=button("",()=>change({view:"local"}));files.append(icon("folder","#e8b866"),document.createTextNode("Local files"));files.setAttribute("aria-pressed",String(state.view==="local"));nav.append(files);
 const inv=button("",()=>change({view:"investigate"}));inv.append(icon("brain","#78c9bd"),document.createTextNode("Investigations"));inv.setAttribute("aria-pressed",String(state.view==="investigate"));nav.append(inv);
 const ws=button("",()=>change({view:"notes"}));ws.append(icon("note"),document.createTextNode("Research workspace"));ws.setAttribute("aria-pressed",String(state.view==="notes"));nav.append(ws);
 const f=$("filters");f.replaceChildren(sub("Knowledge filters"),
  field("Lens",Object.keys(LENSES).map(v=>[v,v]),state.lens,lens=>filterChange({lens})),
  field("Node type",[["","All types"],...Object.entries(TYPES).map(([v,t])=>[v,t.label])],state.type,type=>filterChange({type})),
  field("Collection",[["","All collections"],["submission","Independent submissions"],["foundation","Knowledge Foundation"],["external","External providers"],["local","Session-private files"]],state.collection,collection=>filterChange({collection})),
  field("Domain",[["","All domains"],...[...new Set(Object.values(data.records).map(r=>r.category))].sort().map(v=>[v,v])],state.category,category=>filterChange({category})),
  field("Relationships",[["","All connections"],["explicit","Explicit only"],["discovered","Shared keys only"],["structural","Structural only"],["external","Provider relationships"],["private","Private proposals"],["local","Local containment"]],state.origin,origin=>filterChange({origin})),
  check("Include historical versions",state.historical,historical=>filterChange({historical,visible:state.visible.filter(id=>graph.inScope(id,historical)),focus:graph.inScope(state.focus,historical)?state.focus:null,selected:graph.inScope(state.selected,historical)?state.selected:null,edge:null,tab:graph.inScope(state.tab,historical)?state.tab:null,view:state.view==="detail"?"graph":state.view})),
  check("Isolate matches",state.isolate,isolate=>filterChange({isolate,view:"graph"})));
 const actions=el("div",null,"actions");actions.append(button("Reset filters",()=>filterChange({query:"",category:"",collection:"",type:"",origin:"",lens:"Explorer",historical:true,isolate:false})),button("Build graph",doSearch));f.append(actions);
 renderResults();
 const crumb=$("crumb");crumb.replaceChildren(button("Nexus",reset));
 if(state.drillStack.length){for(const [i,frame] of state.drillStack.entries()){crumb.append(el("span","›"),button(compact(frame.label,22),()=>returnDrill(i)))}crumb.append(el("span","›"),el("span","Scoped view","preview-label"))}
 const n=graph.nodes.get(state.focus)||selected();
 if(n?.work&&n.type!=="work"){const w=graph.nodes.get(workId(n.work));if(w){crumb.append(el("span","›"),button(compact(w.label,32),()=>navigate(w.id)))}}
 if(n){crumb.append(el("span","›"),el("span",compact(n.label,62)))}
 if(state.preview&&state.preview!==state.focus){const p=graph.nodes.get(state.preview);if(p){for(const id of state.trail.slice(-3)){const v=graph.nodes.get(id);if(v&&id!==state.focus&&id!==state.preview)crumb.append(el("span","›"),button(compact(v.label,20),()=>selectNode(id)))}crumb.append(el("span","· Preview: "+compact(p.label,35),"preview-label"))}}
 if(activeEdge())crumb.append(el("span","›"),el("span",REL[activeEdge().type]?.label||activeEdge().type));
 const tabs=$("tabs");tabs.replaceChildren();
 for(const [key,label,available] of [["graph","Nexus",true],["list","Results",true],["detail",state.tab?compact(graph.nodes.get(state.tab)?.label||"Details",30):"Details",!!state.tab],["compare","Compare",!!state.compare],["notes","Research workspace",true],["discover","Discover",true],["investigate","Investigations",true],["local","Local files",state.view==="local"||localSets.size>0],["submit","Submit an idea",state.view==="submit"],["policy","Policy",state.view==="policy"]]){
  if(!available)continue;const b=button(label,()=>change({view:key}));b.setAttribute("aria-pressed",String(state.view===key));tabs.append(b)
 }
}
function renderResults(){
 const list=$("results"),all=graph.search(filters());list.replaceChildren(sub(all.length+" matching nodes"));
 for(const n of all.slice(0,60)){const row=nodeRow(n,()=>navigate(n.id),"result");if(n.id===state.selected)row.classList.add("selected-result");list.append(row)}
 if(all.length>60)list.append(el("p","Showing first 60. Refine the query or open Results.","muted"));
 if(!all.length)list.append(el("p","No matches. Try a broader search.","muted"));
}
function block(parent,title,children){if(!children.length)return;const b=el("section",null,"detail-block");b.append(heading(title),...children);parent.append(b)}
function info(parent,label,value){if(value)parent.append(sub(label),el("p",value))}
function relationRow(e,id){
 const n=graph.nodes.get(e.from===id?e.to:e.from),b=button("",()=>selectNode(n.id),"node-link");
 b.append(icon(nodeIcon(n),appearance(n).color));const t=el("span",null,"row-text");t.append(el("span",n.label,"label"),el("small",(e.predicate||REL[e.type]?.label||e.type)+" · "+(e.status||e.origin)));b.append(t);return b
}
function appendYouTubePlayer(parent,n){
 const src=youtubeEmbed(n);if(!src)return;
 const panel=el("div",null,"resource-quick-preview"),control=button("Load YouTube player",()=>toggle(true)),body=el("div");control.setAttribute("aria-expanded","false");
 function toggle(open){
  body.replaceChildren();control.textContent=open?"Close YouTube player":"Load YouTube player";control.setAttribute("aria-expanded",String(open));control.onclick=()=>toggle(!open);
  if(open){const frame=el("iframe");frame.title="YouTube video player";frame.referrerPolicy="strict-origin-when-cross-origin";frame.allowFullscreen=true;frame.allow="encrypted-media; picture-in-picture; fullscreen";frame.style.width="100%";frame.style.minHeight="200px";frame.style.border="0";frame.src=src;body.append(frame)}
 }
 panel.append(note("Loading the official player contacts YouTube. Playback is not automatic; if embedding is blocked, open the original source."),control,body);parent.append(panel);
}
function provenance(parent,n){
 if(n.external){parent.append(note("External knowledge · provider-reported, not independently verified or published by Backyard Theorists."));if(n.partialReason)parent.append(note(n.partialReason));const coverage=graph.providerCoverage(n.id);if(coverage)info(parent,"Expansion coverage",({"link-only":"Link only · no source content retrieved","not-expanded":"Not expanded · indexed metadata or locator only","provider-partial":"Last expansion returned a partial subset","bounded-result":"Last expansion returned a bounded result; not exhaustive"})[coverage.state]);info(parent,"Provider",PROVIDERS[n.provider].label);info(parent,"Context",n.scope);info(parent,"License / attribution",n.license);info(parent,n.provider==="youtube"&&!n.properties?"Locator added":"Retrieved",n.retrieved);if(n.revision)info(parent,"Revision / edition",String(n.revision));if(n.metadataUpdated)info(parent,"Provider metadata updated",n.metadataUpdated);const a=anchor("View original source ↗",providerSource(n)||n.url);a.target="_blank";a.rel="noopener noreferrer";parent.append(a);
  if(PROVIDERS[n.provider].adapter==="mediawiki"){parent.append(el("small",PROVIDERS[n.provider].label+" contributors; preview shortened where applicable."),anchor("CC BY-SA 4.0","https://creativecommons.org/licenses/by-sa/4.0/"))}
  if(n.provider==="youtube")appendYouTubePlayer(parent,n);
  if(n.provider==="tvmaze")parent.append(anchor("TVmaze attribution and API terms","https://www.tvmaze.com/api"));
  if(n.provider==="gbif"){parent.append(anchor("GBIF citation guidelines","https://www.gbif.org/citation-guidelines"));if(/^[a-f0-9-]{36}$/i.test(n.datasetKey||""))parent.append(anchor("Original checklist dataset","https://www.gbif.org/dataset/"+n.datasetKey))}
  if(n.provider==="europepmc")parent.append(anchor("Europe PMC developer terms","https://europepmc.org/RestfulWebService"));
  if(n.provider==="openlibrary")parent.append(anchor("Open Library API terms","https://openlibrary.org/developers/api"));
  if(n.provider==="crossref")parent.append(note("Deposited bibliographic metadata only. A DOI or citation does not establish peer review or scientific validity."));
  if(n.provider==="dnd5e"){parent.append(el("small","This work includes material from the System Reference Document 5.1 by Wizards of the Coast LLC, available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under CC BY 4.0."),anchor("CC BY 4.0","https://creativecommons.org/licenses/by/4.0/"))}
  const props=el("details");props.append(el("summary","Provider properties · "+(n.properties?.length||0)));for(const p of n.properties||[]){const c=el("div",null,"card");c.append(el("h3",p.property),el("p",p.value));if(p.rank)c.append(el("small","Rank: "+p.rank));if(p.qualifiers&&p.qualifiers!=="{}")c.append(el("small","Qualifiers (bounded preview): "+p.qualifiers));if(p.references&&p.references!=="[]")c.append(el("small","References (bounded preview): "+p.references));props.append(c)}if(n.properties?.length)parent.append(props);
  if(n.previewText)parent.append(heading("Bounded source excerpt"),note("Inert retrieved text, not executed. Open the original for the complete file."),el("pre",n.previewText,"text-preview"));
  if(can(n,"retrieve"))parent.append(button(externalBusy.has(n.id)?"Retrieving…":n.resourceKind==="file"?"Retrieve file preview":n.provider==="youtube"?"Retrieve video metadata and creator":"Retrieve relationships",()=>retrieve(n.id)));
  else{parent.append(note("Link only. Nexus has not fetched or inspected this website."));if(n.provider==="web-link")parent.append(button("Resolve supported resource",()=>resolveLink(n)))}
 }
 if(n.assessment){const a=n.assessment;parent.append(sub("Evidence assessment"),el("p",a.assessment.replaceAll("-"," ")+" · "+a.evidence_kind.replaceAll("-"," ")),el("p",a.scope),el("small","Uncertainty: "+a.uncertainty),el("small",a.review+" · "+a.attribution))}
 if(n.type==="source"){const s=n.source;info(parent,"Credit",s.credit);info(parent,"Edition",s.edition);info(parent,"Accessed",s.accessed);info(parent,"Rights",s.rights);const a=anchor("Visit source ↗",s.url);a.target="_blank";a.rel="noopener noreferrer";parent.append(a)}
 const refs=graph.neighbors(n.id,{historical:state.historical}).filter(v=>v.edge.type==="citation"&&v.node.type==="source");
 if(refs.length){parent.append(sub("Citations"));for(const {edge,node} of refs){parent.append(nodeRow(node,()=>openDetail(node.id)),el("small",edge.source))}}
}
function renderDetails(){
 releaseQuickPreview();
 const d=$("details"),e=activeEdge(),n=selected();d.replaceChildren();
 if(e){
  const c=REL[e.type]||{};d.append(el("div",e.origin.toUpperCase()+" RELATIONSHIP","kind"),heading(e.predicate||c.label||e.type),note(e.origin==="private"?"Private, unreviewed relationship. This is your research proposal, not public evidence.":e.origin==="external"?"Provider-reported relationship. A link or statement is not verified evidence.":e.origin==="discovered"?"Shared classification is not equivalence or evidence.":e.origin==="explicit"?"Inspect attribution, scope and review status.":e.origin==="local"?(e.type==="local-reference"?"Literal source locator match in a private section; not evidence, endorsement or proof of citation.":e.type==="local-shared"?"User-selected shared-content candidate. Lexical overlap is not semantic equivalence or evidence.":"Observed local containment or extracted text structure. Session-private."):"Derived from the canonical publication structure."));
  info(d,"From",graph.nodes.get(e.from).label);d.append(nodeRow(graph.nodes.get(e.from)));info(d,"To",graph.nodes.get(e.to).label);d.append(nodeRow(graph.nodes.get(e.to)));
  info(d,"Reason",e.source||"Canonical "+e.type+" relation");info(d,"Attribution",e.attribution);info(d,"Review status",e.status);if(e.origin==="private"){for(const ref of e.evidence||[]){const n=graph.nodes.get(ref.id);if(n)d.append(nodeRow(n,()=>openDetail(ref.id)));else d.append(el("small",ref.id));info(d,"Inspected revision / locator",[ref.revision,ref.locator].filter(Boolean).join(" · "))}d.append(button("Edit private proposal",()=>editProposal(e.from,e.to,local.relations.find(p=>p.id===e.privateId))),button("Remove private proposal",()=>removeProposal(e.privateId)));}if(e.origin==="external"){info(d,"Property",e.providerProperty);info(d,"Rank",e.rank);info(d,"Qualifiers (bounded preview)",e.qualifiers);info(d,"References (bounded preview)",e.references);info(d,"Revision",e.revision?String(e.revision):"");if(e.referenceKind==="literal-mention"&&Number.isSafeInteger(e.referenceOffset)){info(d,"Text offset (UTF-16)",String(e.referenceOffset));d.append(note("Literal mention in a retrieved excerpt; not a verified citation or evidence."))}const a=anchor("Open provider record ↗",e.source);a.target="_blank";a.rel="noopener noreferrer";d.append(a)}return
 }
 if(!n){d.append(heading("Explore a connection"),el("p","Select any node to view its information and available actions."),note("Click a node to preview its connections. Double-click to expand its neighborhood. Use the Inspector to read details or start an investigation."));return}
 const head=el("div",null,"inspect-head"),t=el("div");t.append(el("div",appearance(n).label+(n.format?" · "+n.format:""),"kind"),heading(n.label));head.append(icon(nodeIcon(n),appearance(n).color),t);d.append(head);
 if(n.description)d.append(el("p",n.description));
 if(n.kind)info(d,"Claim kind",n.kind+" · not an evidence assessment");
 if(typeof n.source==="string")info(d,"Source locator",n.source);
 if(n.collection==="foundation")d.append(note("Knowledge Foundation · source-backed editorial reference; not blanket scientific endorsement."));
 provenance(d,n);
 if(n.record&&n.type!=="work"){info(d,"Version",n.record.version);info(d,"Domain",n.record.category)}
 if(n.type==="topic")d.append(note("Definitions share a discovery label; they need not mean the same thing."));
 if(n.type==="author")d.append(note("Derived from publication credits. No author biography has been submitted."));
 if(n.local){d.append(note("Session-private resource. File contents stay on this device and are never sent to providers."));if(n.connector){info(d,"Connector",n.connector);info(d,"Snapshot retrieved",n.retrieved);d.append(note("Imported metadata only; not a live account connection."))}if(n.type==="local-file"){info(d,"Size",n.size.toLocaleString()+" bytes");if(n.modified)info(d,"Modified",new Date(n.modified).toLocaleString());d.append(button("Download local original",()=>downloadLocal(n)));if(state.view!=="detail")appendIndexAction(d,n)}if(n.type==="local-section"){d.append(button("Open parent document",()=>openDetail(n.parent)));if(state.view!=="detail")appendContentSummary(d,n)}}
 if(n.type==="material"){
  d.append(anchor("Open original / download ↗",n.url));info(d,"Rights",n.item.rights);
 }
 if(state.view!=="detail")appendQuickPreview(d,n);
 const actions=el("div",null,"actions");actions.append(button("Focus",()=>navigateResource("focus",n.id)),button("Expand",()=>navigateResource("expand",n.id)),button("Open details",()=>navigateResource("inspect",n.id)));if(!n.local)actions.append(button(local.pins.includes(n.id)?"Unpin":"Pin",()=>pin(n.id)));
 if(state.expanded.includes(n.id))actions.append(button("Collapse branch",()=>collapse(n.id)));
 if(publicNode(n)&&can(n,"investigate")){const b=button("Investigate this resource",()=>startContextInvestigation(n.id));b.disabled=!!investigation.controller;actions.append(b);if(state.view==="graph"){const inline=button("Investigate in graph",()=>startContextInvestigation(n.id,true));inline.disabled=!!investigation.controller;actions.append(inline)}}if(can(n,"discover"))actions.append(button("Discover related knowledge",()=>openDiscovery(n.label)));actions.append(button(n.type==="local-folder"?"Drill into folder":n.type==="local-file"&&n.contentIndexed?"Drill into sections":n.external&&["repository","directory"].includes(n.resourceKind)?"Drill into repository contents":"Drill into neighborhood",()=>navigateResource("drilldown",n.id)));if(state.view==="graph"&&state.multi.length>1&&eligibleInvestigationSelection(state.multi)){const b=button("Investigate selected resources",()=>startContextInvestigation(state.multi,true));b.disabled=!!investigation.controller;actions.append(b)}if(comparisonPair(state.multi)&&state.view==="graph")actions.append(button("Compare selected resources",()=>startComparison(state.multi)));if(state.multi.length===2&&!state.multi.some(isLocalId))actions.append(button("Propose private relationship",()=>editProposal(...state.multi)));if(can(n,"collect-citation"))actions.append(button("Collect citation",()=>collectCitation(n)));d.append(actions);if(state.preview===n.id)d.append(note("Preview only · double-click or Expand to commit. Existing focus is unchanged."));
 if(n.type==="topic")d.append(button("Compare definitions",()=>change({view:"compare",compare:{type:"topic",id:n.id}})));
 if(n.type==="work"||n.type==="version")d.append(button("Compare versions",()=>change({view:"compare",compare:{type:"work",id:n.work}})));
 if(typeof n.source==="string"&&n.record){const matching=n.record.assets.filter(a=>n.source.includes(a.file));block(d,"Referenced materials",matching.map(a=>nodeRow(graph.nodes.get(assetId(n.record.id,a.file)),()=>openDetail(assetId(n.record.id,a.file)))))}
 const related=graph.neighbors(n.id,{historical:state.historical,origin:state.origin});if(related.length){d.append(heading("Connections · "+related.length));const groups=new Map();for(const v of related){const k=relationGroup(v.edge)+(v.edge.type==="local-contains"?(v.edge.from===n.id?"|children":"|parent"):"");if(!groups.has(k))groups.set(k,[]);groups.get(k).push(v)}for(const [k,vs] of groups){const group=el("details",null,"connection-group"),localEdge=vs[0].edge.type==="local-contains",children=localEdge&&vs[0].edge.from===n.id,name=localEdge?(children?(n.type==="local-file"?"Document sections":"Folder contents"):(n.type==="local-section"?"Parent document":"Parent folder")):vs[0].edge.predicate||REL[vs[0].edge.type]?.label||vs[0].edge.type;group.open=related.length<=12;group.append(el("summary",name+" · "+vs.length));if(localEdge){if(children)group.append(button("Drill into "+name,()=>drillResource(n)));else group.append(button("Open "+name.toLowerCase(),()=>openDetail(vs[0].node.id)))}else group.append(button("Drill into "+name,()=>drillInto(n.id,k,name)));let shown=0;const rows=el("div");const more=button("Show more",()=>add());function add(){for(const v of vs.slice(shown,shown+20))rows.append(relationRow(v.edge,n.id));shown+=20;more.hidden=shown>=vs.length}group.append(rows,more);add();d.append(group)}}
}
function graphView(){
 const scoped=state.scope?drillMembers(graph,state.scope,{historical:state.historical,origin:state.origin}):null;
 const matches=state.isolate?graph.search(filters()).map(n=>n.id):null;
 const roots=scoped?(matches?scoped.filter(id=>matches.includes(id)):scoped):matches||state.visible;
 const allowed=new Set((scoped||matches?roots:[...graph.nodes.keys()]).filter(id=>!state.hidden.includes(id)));
 return branchView(graph,{roots,expanded:state.isolate?[]:state.expanded,pins:state.isolate||scoped?[]:local.pins,focus:state.focus,preview:state.preview,trail:state.trail,historical:state.historical,origin:state.origin,allowed})
}
function drillResource(n){if(n.external&&["repository","directory"].includes(n.resourceKind)){drillInto(n.id,JSON.stringify(["external","external-link","Repository contains"]),"Repository contents","outgoing");return}if(n.type==="local-file"&&n.contentIndexed){drillInto(n.id,JSON.stringify(["local","local-contains","Contains text section"]),"Document sections","outgoing");return}if(n.type==="local-folder"){const e=graph.neighbors(n.id).find(v=>v.edge.type==="local-contains"&&v.edge.from===n.id)?.edge;drillInto(n.id,e?relationGroup(e):JSON.stringify(["local","local-contains",""]),"Folder contents","outgoing")}else drillInto(n.id)}
function drillInto(id,group=null,label="All relationships",direction=null){
 if(!graph.nodes.has(id))return;
 if(state.drillStack.length>=8){$("status").textContent="Drilldown depth limit reached; return to a parent before drilling further.";return}
 const root=graph.nodes.get(id),scope={root:id,group,...(direction==="outgoing"?{direction}:{})};
 const frame={label:state.scope?graph.nodes.get(state.scope.root)?.label||state.scope.root:"Parent canvas",state:canvasState(state,false)};
 const roots=drillMembers(graph,scope,{historical:true,origin:""});
 change({view:"graph",scope,drillStack:[...state.drillStack,frame],focus:id,selected:id,edge:null,visible:roots,expanded:[],preview:null,trail:[],multi:[],hidden:[],hiddenEdges:[],positions:[],camera:null,spotlight:false,query:"",category:"",collection:"",type:"",origin:"",lens:"Explorer",historical:true,isolate:false});
 $("status").textContent="Drilldown: "+root.label+" · "+label+" · "+roots.length+" nodes (bounded)";
}
function returnDrill(index=state.drillStack.length-1){
 const frame=state.drillStack[index];if(!frame)return;
 change({...restore(frame.state),drillStack:state.drillStack.slice(0,index)});
}
function applyLayout(mode){
 const ids=graphView().visible,positions=mode==="grouped"?groupedLayout(ids,graph):layout(ids,state.focus);
 change({positions:[...positions],camera:null});
}
// Session presentation preference only; no graph history or research data changes.
let graphToolsOpen=false;
function focusGraphNode(id){const root=$("content").querySelector('svg[aria-label="Interactive knowledge graph"]');if(!root)return;const node=[...root.querySelectorAll(".graph-node")].find(g=>g.dataset.node===id);(node||root).focus({preventScroll:true})}
function renderGraph(){
 disposeThumbnails();disposeGraphPreview();
 const content=$("content");content.className="graph-view";content.replaceChildren();
 const view=graphView(),ids=view.visible,es=graph.induced(ids,state.origin).filter(e=>!state.hiddenEdges.includes(e.id)),positions=previewLayout(view.committed,ids,state.focus,state.preview,state.positions,graph),tools=el("div",null,"canvas-tools"),wrap=el("div",null,"graph-wrap");
 state.positions=[...positions];rootStatus(view);
 const collection=operationSnapshots.get(state.resultCollection);
 const descriptor=collection&&operationViews[collection.kind];
 const members=descriptor?collection.ids.filter(id=>positions.has(id)):[];
 if((graphOperation==="compare"||graphOperation==="finding")&&collection?.kind!==graphOperation)graphOperation=null;
 // Operation and membership are a session projection, not indexed knowledge.
 const opPoint=members.length?{x:members.reduce((sum,id)=>sum+positions.get(id).x,0)/members.length,y:Math.min(...[...positions.values()].map(p=>p.y))-125}:null;
 function rootStatus(v){content.dataset.focus=state.focus||"";content.dataset.preview=state.preview||"";content.dataset.expanded=JSON.stringify(state.expanded);content.dataset.previewCount=String(v.added.length)}
 const root=svg("svg",{"aria-label":"Interactive knowledge graph",role:"group",tabindex:0,preserveAspectRatio:"xMidYMid meet"}),defs=svg("defs"),layer=svg("g");
 const pattern=svg("pattern",{id:"grid",width:32,height:32,patternUnits:"userSpaceOnUse"});pattern.append(svg("circle",{cx:1,cy:1,r:1,fill:"#52617f",opacity:".25"}));defs.append(pattern);root.append(defs,svg("rect",{x:-100000,y:-100000,width:200000,height:200000,fill:"url(#grid)"}),layer);
 const pointValues=[...positions.values(),...(opPoint?[opPoint]:[])],xs=pointValues.map(p=>p.x),ys=pointValues.map(p=>p.y);
 let fitted=pointValues.length?[Math.min(...xs)-145,Math.min(...ys)-100,Math.max(500,Math.max(...xs)-Math.min(...xs)+290),Math.max(400,Math.max(...ys)-Math.min(...ys)+200)]:[-250,-200,500,400];
 let cam=Array.isArray(state.camera)&&state.camera.length===4?state.camera.slice():fitted.slice();
 state.camera=cam.slice();store(true);
 const overview=svg("svg",{class:"minimap",viewBox:fitted.join(" "),role:"img","aria-label":"Graph overview; click to center"});
 for(const p of positions.values())overview.append(svg("circle",{cx:p.x,cy:p.y,r:12,fill:"#93b2ff",opacity:".65"}));
 const viewport=svg("rect",{fill:"#66cef9","fill-opacity":".09",stroke:"#66cef9","stroke-width":5});overview.append(viewport);
 const graphPreview=createGraphPreview(wrap,root);disposeGraphPreview=graphPreview.dispose;
 const thumbnails=createThumbnails(root);disposeThumbnails=thumbnails.dispose;
 const apply=()=>{graphPreview.close();root.setAttribute("viewBox",cam.join(" "));root.classList.toggle("zoom-distant",cam[2]>2400);["x","y","width","height"].forEach((k,i)=>viewport.setAttribute(k,cam[i]));thumbnails.update(cam)};
 overview.addEventListener("click",e=>{const p=overview.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const v=p.matrixTransform(overview.getScreenCTM().inverse());cam=[v.x-cam[2]/2,v.y-cam[3]/2,cam[2],cam[3]];apply();persist()});
 function persist(){state.camera=cam.slice();store(true)}
 const zoom=(factor,cx=.5,cy=.5)=>{const w=Math.min(30000,Math.max(120,cam[2]*factor)),h=cam[3]*w/cam[2];cam=[cam[0]+(cam[2]-w)*cx,cam[1]+(cam[3]-h)*cy,w,h];apply();persist()};
 const pan=(dx,dy)=>{cam=[cam[0]+dx*cam[2]*.12,cam[1]+dy*cam[3]*.12,cam[2],cam[3]];apply();persist()};
 const frame=id=>{const p=positions.get(id);if(!p)return;const ratio=cam[3]/cam[2],w=Math.min(30000,Math.max(300,180/ratio)),h=w*ratio;cam=[p.x-w/2,p.y-h/2,w,h];apply();persist()};
 const minus=button("−",()=>zoom(1.25)),plus=button("+",()=>zoom(.8)),fit=button("Fit",()=>{cam=fitted.slice();apply();persist()});
 minus.setAttribute("aria-label","Zoom out");plus.setAttribute("aria-label","Zoom in");fit.id="fit-graph";
 const expand=button("Expand selection",()=>navigateResource("expand",state.selected)),collapseButton=button("Collapse selection",()=>collapse(state.selected)),clear=button("Clear preview",clearPreview);
 expand.disabled=!selected();collapseButton.disabled=!state.expanded.includes(state.selected);clear.disabled=!(state.preview||state.trail.length||state.multi.length||state.edge||state.spotlight);
 const actions=button("Actions",()=>{const r=actions.getBoundingClientRect();openMenu(state.selected,state.edge,r.left,r.bottom)});
 const extra=el("div",null,"canvas-extra");extra.id="graph-extra-tools";extra.setAttribute("role","group");extra.setAttribute("aria-label","Additional graph tools");
 const more=button("More tools",()=>{graphToolsOpen=!graphToolsOpen;updateTools()});
 more.setAttribute("aria-controls",extra.id);
 function updateTools(){more.setAttribute("aria-expanded",String(graphToolsOpen));extra.hidden=!graphToolsOpen}
 const thumbToggle=button("Image thumbnails",()=>{showThumbnails=!showThumbnails;thumbToggle.setAttribute("aria-pressed",String(showThumbnails));thumbnails.update(cam)});thumbToggle.setAttribute("aria-pressed",String(showThumbnails));thumbToggle.title="Show image thumbnails when zoomed in; distant views retain icons.";
 extra.append(thumbToggle,button("Pinned",showPinned),button("Find path",pathPinned),button("Restore hidden",()=>change({hidden:[],hiddenEdges:[]})),button("Save canvas",()=>change({view:"notes"})),button("Group by type",()=>applyLayout("grouped")),button("Radial layout",()=>applyLayout("radial")));
 const discoverySurface=el("section",null,"graph-operation-surface");discoverySurface.id="graph-discovery-operation";
 const searchOperation=button("Search public sources",()=>showOperation(graphOperation==="search"?null:"search",true));
 searchOperation.setAttribute("aria-controls",discoverySurface.id);
 function showOperation(kind,focus=false){
  if(graphOperation==="search"&&kind!=="search")cancelDiscovery();
  graphOperation=kind;discoverySurface.replaceChildren();discoverySurface.hidden=!kind;
  searchOperation.setAttribute("aria-expanded",String(kind==="search"));
  if(!kind){if(focus)searchOperation.focus();return}
  discoverySurface.setAttribute("aria-label",kind==="search"?"Graph search operation":kind==="compare"?"Graph comparison operation":kind==="finding"?"Graph finding operation":"Graph investigation panel");
  if(kind==="search"){
   discoverySurface.append(el("h2","Public discovery"),el("p","Enter a public search term and choose providers. Nothing is sent until you run the search.","muted"));
   discoverySurface.append(publicUrlForm({compact:true}));
    const controls=el("div");controls.id="discovery-controls";controls.dataset.compact="true";discoverySurface.append(controls);refreshDiscoveryControls();
   if(focus)controls.querySelector('input[type="search"]')?.focus();
  }else if(kind==="compare"&&collection?.kind==="compare"){
   const close=button("Close comparison",()=>{showOperation(null);const marker=layer.querySelector(".operation-node");(marker||root).focus({preventScroll:true})});
   discoverySurface.append(close,el("h2","Resource comparison"),note("Indexed public resources only. No external request or automated verdict."));
   try{const result=createCommands(graph).execute("nexus_compare",{left:collection.ids[0],right:collection.ids[1]});appendOperationComparison(discoverySurface,result)}
   catch(e){discoverySurface.append(note(e.message))}
   if(focus)close.focus({preventScroll:true});
  }else if(kind==="finding"&&collection?.kind==="finding"){
   const close=button("Close finding",()=>{showOperation(null);(layer.querySelector(".operation-node")||root).focus({preventScroll:true})});
   discoverySurface.append(close,el("h2","Unreviewed investigation finding"));
   appendFindingProjection(discoverySurface,collection);
   if(focus)close.focus({preventScroll:true});
  }else if(kind==="investigate"){
   const close=button("Close investigation panel",()=>{showOperation(null);focusGraphNode(state.selected)}),full=button("Open full investigation",()=>change({view:"investigate"}));
   discoverySurface.append(close,full,el("h2","Contextual investigation"),el("small","Closing this panel does not cancel an active investigation. Reopen it through More tools or Investigations."));
   const controls=el("div",null,"graph-investigation-controls");controls.id="graph-investigation-controls";discoverySurface.append(controls);renderInvestigation();
   if(focus)controls.querySelector("textarea")?.focus({preventScroll:true});
  }
 }
 const resume=button("Investigation panel",()=>showOperation(graphOperation==="investigate"?null:"investigate",true));extra.append(resume);
 updateTools();tools.append(minus,plus,fit,button("Home",reset),expand,collapseButton,clear,actions,searchOperation,more,extra);
 if(state.scope){const rootNode=graph.nodes.get(state.scope.root);const scopeBar=el("div",null,"scope-bar");scopeBar.append(el("span","Scoped neighborhood · "+(rootNode?.label||state.scope.root)),button("Return to parent canvas",()=>returnDrill()));tools.append(scopeBar)}
 const showGuide=!collection&&!state.focus&&!state.selected&&!state.edge&&!state.scope&&!state.query&&!state.category&&!state.type&&!state.collection&&!state.origin&&state.lens==="Explorer"&&!state.isolate;
 const filtersActive=state.query||state.category||state.collection||state.type||state.lens!=="Explorer";
 const matched=id=>!filtersActive||graph.matches(graph.nodes.get(id),filters())||id===state.selected||local.pins.includes(id);
 const markerIDs=new Map();let mi=0;
 for(const [key,rel] of Object.entries(REL)){const mid="arrow-"+mi++;markerIDs.set(key,mid);const m=svg("marker",{id:mid,viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:6,markerHeight:6,orient:"auto-start-reverse"});m.append(svg("path",{d:"M0 0L10 5 0 10z",fill:rel.color}));defs.append(m)}
 for(const e of es){
  const a=positions.get(e.from),b=positions.get(e.to);if(!a||!b)continue;const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
  const x1=a.x+ux*21,y1=a.y+uy*21,x2=b.x-ux*25,y2=b.y-uy*25,bend=Math.min(22,len*.1);
  const path="M"+x1+" "+y1+" Q"+((x1+x2)/2-uy*bend)+" "+((y1+y2)/2+ux*bend)+" "+x2+" "+y2;
  const rel=REL[e.type]||{color:"#8793b4",label:e.type},g=svg("g",{class:"graph-edge",tabindex:0,role:"button","aria-label":(e.predicate||rel.label)+": "+graph.nodes.get(e.from).label+" to "+graph.nodes.get(e.to).label});
  g.dataset.edge=e.id;const style={d:path,fill:"none",stroke:rel.color,"stroke-width":1.5,opacity:matched(e.from)&&matched(e.to)?.75:.13,class:"visible"};
  if(e.origin==="private")style["stroke-dasharray"]="4 5";else if(e.origin==="external")style["stroke-dasharray"]="10 3 2 3";else if(e.origin==="discovered")style["stroke-dasharray"]="2 6";else if(e.status==="proposed"||e.status==="disputed")style["stroke-dasharray"]="7 4";
  if(e.origin!=="discovered")style["marker-end"]="url(#"+markerIDs.get(e.type)+")";
  g.append(svg("title",{},(e.predicate||rel.label)+" · "+(e.status||e.origin)),svg("path",style),svg("path",{d:path,class:"hit"}));g.onclick=()=>selectEdge(e.id);g.onkeydown=ev=>{if(ev.key==="ContextMenu"||(ev.shiftKey&&ev.key==="F10")){ev.preventDefault();const p=g.getBoundingClientRect();openMenu(null,e.id,p.x,p.y)}else if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();selectEdge(e.id)}};layer.append(g)
 }
 if(opPoint){
  for(const id of members){const p=positions.get(id);layer.append(svg("line",{class:"operation-membership","data-result-member":id,x1:opPoint.x,y1:opPoint.y+27,x2:p.x,y2:p.y-30,"aria-hidden":"true","pointer-events":"none"}))}
  const op=svg("g",{transform:"translate("+opPoint.x+" "+opPoint.y+")",class:"operation-node",tabindex:0,role:"button","aria-label":descriptor.name+": "+descriptor.title(collection),"aria-controls":"graph-discovery-operation"});
  op.append(svg("title",{},"Open operation (no automatic network request)"),svg("rect",{x:-100,y:-28,width:200,height:56,rx:9}),svg("text",{x:0,y:-7,"text-anchor":"middle",class:"operation-kind"},descriptor.label.toUpperCase()+" · "+members.length+"/"+collection.ids.length),svg("text",{x:0,y:13,"text-anchor":"middle"},compact(descriptor.title(collection),27)));
  const reopen=()=>{
   if(collection.kind==="search"){
    cancelDiscovery();discovery.query=collection.query;discovery.providers=[...collection.providers];
    if(discovery.epoch!==collection.epoch){discovery.results=[];discovery.executedQuery="";discovery.status="Search parameters restored. Run again to retrieve candidates."}
   }
   showOperation(collection.kind,true);
  };
  op.onclick=reopen;op.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();reopen()}};
  layer.append(op);
 }
 const entryNode=[state.selected,state.focus,ids[0]].find(id=>ids.includes(id));
 for(const id of ids){
  const n=graph.nodes.get(id),p=positions.get(id),c=appearance(n).color,g=svg("g",{transform:"translate("+p.x+" "+p.y+")",class:"graph-node",tabindex:id===entryNode?0:-1,role:"button","aria-label":appearance(n).label+": "+n.label,opacity:matched(id)?1:.22});
  g.dataset.node=id;g.dataset.icon=nodeIcon(n);g.classList.toggle("preview-new",view.added.includes(id));g.classList.toggle("expanded",state.expanded.includes(id));g.append(svg("title",{},n.label),svg("circle",{r:30,fill:c,"fill-opacity":".12",stroke:c,"stroke-width":1.5,class:"halo"}),svg("circle",{r:21,fill:"#172137",stroke:c,"stroke-width":id===state.focus?2:1.3}),svg("path",{d:ICONS[nodeIcon(n)]||ICONS.file,transform:"translate(-10 -10) scale(.83)",fill:"none",stroke:c,"stroke-width":1.8,"stroke-linecap":"round","stroke-linejoin":"round"}),svg("text",{x:0,y:38,"text-anchor":"middle",class:"node-text"},compact(n.label,31)),svg("text",{x:0,y:51,"text-anchor":"middle",class:"node-type"},n.format||appearance(n).label));
  graphPreview.bind(g,n);if(thumbnailEligible(n))thumbnails.bind(g,n,p);
  g.onclick=ev=>clickNode(id,ev);g.onfocus=()=>{for(const v of layer.querySelectorAll(".graph-node"))v.setAttribute("tabindex",v===g?"0":"-1")};layer.append(g)
 }
 // Keyboard operations share mouse navigation and camera paths.
 root.addEventListener("keydown",ev=>{
  if(ev.defaultPrevented||ev.ctrlKey||ev.altKey||ev.metaKey||menu)return;
  const node=ev.target.closest?.(".graph-node"),edge=ev.target.closest?.(".graph-edge"),id=node?.dataset.node||[state.selected,state.focus,entryNode].find(v=>positions.has(v)),key=ev.key,lower=key.toLowerCase();
  const take=()=>{ev.preventDefault();ev.stopPropagation()};
  const choose=next=>{if(!next||!positions.has(next))return;cam=revealPoint(cam,positions.get(next));apply();persist();selectNode(next);focusGraphNode(next)};
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(Object.hasOwn(directions,key)){take();if(ev.shiftKey)pan(...directions[key]);else choose(node?directionalNode(positions,id,key):id);return}
  if(!ev.shiftKey&&Object.hasOwn({w:1,a:1,s:1,d:1},lower)){take();pan(...({w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]}[lower]));return}
  if(lower==="f"){take();if(ev.shiftKey)frame(id);else fit.click();return}
  if(key==="+"||key==="="||key==="-"||key==="−"){take();zoom(key==="+"||key==="="? .8:1.25);return}
  if(key==="Home"&&!ev.shiftKey){take();reset();focusGraphNode(state.selected);return}
  if(key==="Escape"){take();if(graphPreview.isOpen()){graphPreview.close(true);return}clearPreview();focusGraphNode(state.selected);return}
  if(edge)return;
  if((key==="ContextMenu"||(ev.shiftKey&&key==="F10"))&&node){take();const p=node.getBoundingClientRect();openMenu(id,null,p.x,p.y);return}
  if(ev.shiftKey&&key===" "&&node&&id){take();toggleMulti(id);focusGraphNode(id);return}
  if(ev.shiftKey||!id)return;
  if(key==="Enter"){take();choose(id)}
  else if(key===" "){take();navigateResource("expand",id);focusGraphNode(id)}
  else if(lower==="p"&&graphPreview.canOpen(id)){take();graphPreview.openById(id)}
  else if(lower==="i"){take();navigateResource("inspect",id);const h=$("content").querySelector("h1");if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
 });
 let drag=null;
 const coord=e=>{const p=root.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(root.getScreenCTM().inverse())};
 root.addEventListener("contextmenu",e=>{e.preventDefault();const n=e.target.closest(".graph-node"),edge=e.target.closest(".graph-edge");openMenu(n?.dataset.node||null,edge?.dataset.edge||null,e.clientX,e.clientY)});
 root.addEventListener("pointerdown",e=>{
  if(drag||!(e.button===1||(e.button===0&&!e.target.closest(".graph-node,.graph-edge,.operation-node"))))return;
  e.preventDefault();lastNodeClick=null;drag={id:e.pointerId,x:e.clientX,y:e.clientY,cam:cam.slice(),scale:root.getScreenCTM().a,moved:false,button:e.button};
  root.setPointerCapture(e.pointerId);root.classList.add("dragging")
 });
 root.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>3)drag.moved=true;cam=[drag.cam[0]-dx/drag.scale,drag.cam[1]-dy/drag.scale,drag.cam[2],drag.cam[3]];apply()});
 function endDrag(e){if(drag&&drag.id===e.pointerId){const was=drag;drag=null;root.classList.remove("dragging");persist();if(e.type==="pointerup"&&was.button===0&&!was.moved&&state.preview)clearPreview()}}
 root.addEventListener("pointerup",endDrag);root.addEventListener("pointercancel",endDrag);root.addEventListener("lostpointercapture",endDrag);
 root.addEventListener("auxclick",e=>{if(e.button===1)e.preventDefault()});
 root.addEventListener("mousedown",e=>{if(e.button===1)e.preventDefault()});
 root.addEventListener("wheel",e=>{e.preventDefault();const p=coord(e);zoom(e.deltaY>0?1.12:.89,(p.x-cam[0])/cam[2],(p.y-cam[1])/cam[3])},{passive:false});
 wrap.append(root);if(ids.length>1)wrap.append(overview);apply();const legend=el("div",null,"legend");
 for(const v of new Map(ids.map(id=>{const a=appearance(graph.nodes.get(id));return [a.label,a]})).values()){const l=el("span"),dot=el("i",null,"dot");dot.style.color=v.color;l.append(dot,document.createTextNode(v.label));legend.append(l)}
 for(const [key,label,cls] of [["explicit","Explicit / reviewed",""],["proposed","Proposed / disputed","dash"],["discovered","Shared discovery key","dotted"],["external","Provider-reported","dash"],["private","Private proposal","dash"]]){const l=el("span"),line=el("i",null,"legend-line "+cls);line.style.color="#93a3c6";l.append(line,document.createTextNode(label));legend.append(l)}
 if(opPoint){const l=el("span");l.append(svg("svg",{width:20,height:10,"aria-hidden":"true"}),document.createTextNode(descriptor.membership));l.firstChild.append(svg("line",{x1:0,y1:5,x2:20,y2:5,class:"operation-membership"}));legend.append(l)}
 for(const [key,rel] of Object.entries(REL)){if(!es.some(e=>e.type===key))continue;const l=el("span"),line=el("i",null,"legend-line");line.style.color=rel.color;l.append(line,document.createTextNode(rel.label));legend.append(l)}
 content.append(tools);if(!ids.length||showGuide)content.append(graphGuidance(!ids.length));content.append(discoverySurface,wrap,legend);showOperation(graphOperation);thumbnails.update(cam);markSelection();$("status").textContent=ids.length+" visible nodes · "+es.length+" connections · "+graph.nodes.size+" indexed nodes"+(ids.length===LIMIT?" · display limit reached":"")+(state.preview?" · preview: "+view.added.length+" additional nodes":"")+(state.scope?" · scoped neighborhood":"")+" · click to preview · double-click to expand · focus graph for arrows, Shift+arrows to pan, P for quick preview, F to fit";
}
function sheet(title,description,wide=false){const content=$("content");content.className="";content.replaceChildren();const s=el("article",null,"sheet"+(wide?" wide":""));s.append(el("h1",title));if(description)s.append(el("p",description,"muted"));content.append(s);return s}
function renderList(){const all=graph.search(filters()),s=sheet(state.collection==="foundation"?"Knowledge Foundation":"Knowledge results",state.collection==="foundation"?"Source-backed reference knowledge with scope, uncertainty and provenance. "+all.length+" matching nodes.":all.length+" matching nodes. These are views of the same network.");s.append(button("Build graph from results",doSearch));for(const n of all.slice(0,200)){const c=el("div",null,"card");c.append(nodeRow(n,()=>openDetail(n.id)),el("p",compact(n.description||"",250),"muted"),button("Explore network",()=>navigate(n.id)));s.append(c)}if(all.length>200)s.append(note("Showing first 200. Refine your search."));if(!all.length)s.append(note("No matching knowledge."))}
function detailsList(s,n,title,types){
 const arr=graph.neighbors(n.id,{historical:state.historical}).filter(v=>types.includes(v.node.type));block(s,title,arr.map(v=>nodeRow(v.node,()=>openDetail(v.node.id))))
}
function renderDetail(){
 const n=graph.nodes.get(state.tab);if(!n){sheet("No selection","Choose a node to open its details.");return}
 const s=sheet(n.label,appearance(n).label+(n.format?" · "+n.format:""),n.type==="material"||n.type==="local-file");const bar=el("div",null,"actions");bar.append(button("Explore in Nexus",()=>navigate(n.id)));if(!n.local)bar.append(button(local.pins.includes(n.id)?"Unpin":"Pin",()=>{pin(n.id);renderDetail()}));s.append(bar);
 if(n.type==="material"||n.type==="local-file"){if(n.local)appendIndexAction(s,n);renderMaterial(s,n);return}
 if(n.type==="local-section"){s.append(note(n.derivedEngine?"Unreviewed "+n.derivedEngine+" generated text; transcription/OCR may be inaccurate. The original source is authoritative.":"Private extracted text; the original file is authoritative."),el("p",n.description+" · "+n.source),button("Open parent document",()=>openDetail(n.parent)),el("pre",n.text,"text-preview"));appendContentSummary(s,n);return}
 if(n.type==="local-folder"){s.append(note(n.connector?"Imported read-only account metadata. No live access or account actions.":"Browser-selected folder contents. No filesystem scanning or uploading."),button("Drill into folder",()=>drillResource(n)));const children=graph.neighbors(n.id).filter(v=>v.edge.type==="local-contains"&&v.edge.from===n.id).map(v=>v.node);s.append(heading("Contents · "+children.length));const list=el("div");let shown=0;const more=button("Show more files",()=>append());function append(){for(const child of children.slice(shown,shown+50))list.append(nodeRow(child,()=>openDetail(child.id)));shown+=50;more.hidden=shown>=children.length}s.append(list,more);append();return}
 s.append(el("p",n.description||""));if(n.type==="local-remote"){s.append(note("Private imported metadata · "+n.connector+" · "+n.retrieved+". No original content or live account access."));return}if(typeof n.source==="string")s.append(sub("Source"),el("p",n.source));provenance(s,n);if(n.kind)s.append(note("Claim type: "+n.kind+". Not a verified truth rating."));
 if(n.type==="work"||n.type==="version"){
  const versions=graph.versions(n.work);s.append(note("Publication is not endorsement. Historical versions retain their original definitions and claims."),heading("Version history"));
  for(const v of versions){const c=el("div",null,"card");c.append(nodeRow(graph.nodes.get(v.id),()=>openDetail(v.id)),el("small",v.version+" · published "+v.published+(graph.current.has(v.id)?" · current":"")),el("p",v.summary));s.append(c)}
  s.append(button("Compare versions",()=>change({view:"compare",compare:{type:"work",id:n.work}})));
  const v=n.type==="version"?n:graph.nodes.get(versions[0]?.id);if(v){s.append(heading("Selected version · "+v.record.version),el("p",v.record.authors.map(a=>a.name).join(", ")+" · "+v.record.license));detailsList(s,v,"Original materials",["material"]);detailsList(s,v,"Definitions",["concept"]);detailsList(s,v,"Claims",["claim"]);detailsList(s,v,"Sources",["source"]);detailsList(s,v,"Authors",["author"]);s.append(heading("Cite this version"),el("p",v.record.authors.map(a=>a.name).join(", ")+". "+v.record.title+". "+v.record.version+" ("+v.record.published+"). Backyard Theorists. "+new URL("#work/"+encodeURIComponent(v.id),location.href).href))}
 }else if(n.type==="topic"){s.append(note("Discovery keys group terminology; they do not assert identical meaning."),button("Compare definitions",()=>change({view:"compare",compare:{type:"topic",id:n.id}})));detailsList(s,n,"Definitions",["concept"])}
 else if(n.external){detailsList(s,n,"Retrieved connections",["external"]);if(["repository","directory"].includes(n.resourceKind))s.append(button("Drill into repository contents",()=>drillResource(n)))}
 else if(n.type==="source"){detailsList(s,n,"Cited by",["version","concept","claim"])}
 else if(n.type==="author"){s.append(note("This profile is derived from public author credits. Author-provided biography and links can be submitted by email."));detailsList(s,n,"Publications and versions",["version"])}
 else{detailsList(s,n,"Related knowledge",["topic","concept","claim","version","material","source"]);if(n.record&&typeof n.source==="string"){const arr=n.record.assets.filter(a=>n.source.includes(a.file));block(s,"Source materials",arr.map(a=>nodeRow(graph.nodes.get(assetId(n.record.id,a.file)),()=>openDetail(assetId(n.record.id,a.file)))))}}
}
const MAX_PREVIEW=1024*1024;
async function readBounded(url){
 const r=await fetch(url);if(!r.ok)throw Error("Material unavailable");
 const reader=r.body?.getReader();if(!reader)throw Error("Streaming preview unavailable");
 let total=0,truncated=false;const decoder=new TextDecoder(),parts=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;const room=MAX_PREVIEW-total;parts.push(decoder.decode(value.subarray(0,room),{stream:true}));total+=Math.min(value.length,room);if(value.length>room||total>=MAX_PREVIEW){truncated=true;await reader.cancel();break}}parts.push(decoder.decode());return {text:parts.join(""),truncated}}finally{reader.releaseLock()}
}
function csvRows(text,max=201){const rows=[];let row=[],field="",quoted=false;const push=()=>{row.push(field);field=""};for(let i=0;i<text.length&&rows.length<max;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(!quoted&&c===","){push()}else if(!quoted&&(c==="\n"||c==="\r")){if(c==="\r"&&text[i+1]==="\n")i++;push();rows.push(row);row=[]}else field+=c}if((field||row.length)&&rows.length<max&&!quoted){push();rows.push(row)}return rows}
// Media element construction is shared by quick and expanded presentations.
function mediaElement(n,viewer,url,quick=false){
 if(viewer.kind==="image"){const im=el("img");im.src=url;im.alt=n.label;if(quick)im.loading="lazy";return im}
 const media=el(viewer.kind,null,"preview media-player");media.controls=true;media.preload=quick?"none":"metadata";media.src=url;return media;
}
// Both quick presentation surfaces use the same media construction and release path.
function mountQuickContent(parent,n,viewer){
 let url=null,media=null,active=true;
 if(viewer.kind==="text"||viewer.kind==="table"){
  const pre=el("pre","Loading preview…","text-preview quick-text"),caption=el("small","Inert text · up to 2048 characters");parent.append(pre,caption);
  const file=viewer.source==="section"?null:localHandle(n);
  const body=viewer.source==="section"?Promise.resolve(n.text):file?file.slice(0,8192).text():Promise.reject(Error("File unavailable"));
  body.then(text=>{if(active){pre.textContent=text.slice(0,2048)||"(Empty text)";if(viewer.source==="section"&&n.derivedEngine)caption.textContent="Unreviewed extracted text · up to 2048 characters"}}).catch(()=>{if(active)pre.textContent="Preview unavailable."});
  return ()=>{active=false;pre.remove();caption.remove()}
 }
 try{
  const file=n.local?localHandle(n):null;if(n.local&&!file)throw Error("File unavailable");
  url=n.local?URL.createObjectURL(previewBlob(file,n)):n.url;
  media=mediaElement(n,viewer,url,true);parent.append(media);
 }catch{if(n.local&&url)URL.revokeObjectURL(url);url=null;parent.append(note("Preview unavailable. Open the resource details."))}
 return ()=>{if(!active)return;active=false;if(media){if(viewer.kind!=="image"){media.pause();media.removeAttribute("src");media.load()}else media.removeAttribute("src");media.remove()}if(n.local&&url)URL.revokeObjectURL(url)}
}
function openPreviewDetails(id){
 if(!navigateResource("inspect",id))return;
 const h=$("content").querySelector("h1");if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
}
// Bounded still-image decorations; viewport selection is independent of resource identity.
function createThumbnails(root){
 const entries=new Map(),mounted=new Map(),failed=new Set();let frame=null,active=true;
 function remove(id){const m=mounted.get(id);if(!m)return;m.image.remove();m.icon.style.removeProperty("visibility");if(m.local)URL.revokeObjectURL(m.url);mounted.delete(id)}
 function refresh(camera){
  if(!active)return;
  const scale=root.getScreenCTM()?.a||0;
  const wanted=new Set(showThumbnails?thumbnailTargets([...entries.values()].filter(e=>!failed.has(e.id)),camera,scale,state.selected):[]);
  for(const id of mounted.keys())if(!wanted.has(id))remove(id);
  for(const id of wanted){if(mounted.has(id))continue;const e=entries.get(id),n=e.n,icon=e.g.querySelector("path");if(!icon||graph.nodes.get(id)!==n)continue;
   let url;try{url=n.local?URL.createObjectURL(previewBlob(localHandle(n),n)):n.url}catch{failed.add(id);continue}
   const image=svg("image",{x:-15,y:-15,width:30,height:30,href:url,preserveAspectRatio:"xMidYMid meet",class:"node-thumbnail","aria-hidden":"true","pointer-events":"none"});
   mounted.set(id,{image,icon,url,local:n.local});
   image.addEventListener("load",()=>{if(mounted.get(id)?.image===image)icon.style.visibility="hidden"},{once:true});
   image.addEventListener("error",()=>{if(mounted.get(id)?.image===image){failed.add(id);remove(id)}},{once:true});
   e.g.insertBefore(image,icon.nextSibling);
  }
 }
 let lastCamera=null;
 const observer=new ResizeObserver(()=>{if(lastCamera)update(lastCamera)});observer.observe(root);
 function update(camera){if(!active)return;lastCamera=camera.slice();if(frame!==null)cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=null;refresh(lastCamera)})}
 return {bind:(g,n,p)=>entries.set(n.id,{id:n.id,g,n,x:p.x,y:p.y}),update,dispose:()=>{active=false;observer.disconnect();if(frame!==null)cancelAnimationFrame(frame);for(const id of mounted.keys())remove(id);entries.clear();failed.clear()}};
}
function createGraphPreview(wrap,root){
 const lifetime=new AbortController(),signal=lifetime.signal,eligible=new Map();
 let panel=null,anchor=null,resourceId=null,showTimer=null,hideTimer=null,engaged=false,release=()=>{};
 function cancelShow(){clearTimeout(showTimer);showTimer=null}
 function cancelHide(){clearTimeout(hideTimer);hideTimer=null}
 function close(restore=false){
  cancelShow();cancelHide();const target=anchor;release();release=()=>{};
  panel?.remove();panel=null;anchor=null;resourceId=null;engaged=false;
  if(restore&&target?.isConnected)target.focus({preventScroll:true});
 }
 function scheduleClose(){cancelHide();if(!engaged)hideTimer=setTimeout(()=>close(),240)}
 function place(){
  if(!panel||!anchor)return;
  const w=wrap.getBoundingClientRect(),a=anchor.getBoundingClientRect(),p=panel.getBoundingClientRect(),gap=10;
  const right=a.right-w.left+gap,left=a.left-w.left-p.width-gap;
  let x=right+p.width<=w.width-4?right:left>=4?left:Math.max(4,Math.min(right,w.width-p.width-4));
  let y=a.top-w.top;
  if(right+p.width>w.width-4&&left<4){const below=a.bottom-w.top+gap,above=a.top-w.top-p.height-gap;y=below+p.height<=w.height-4?below:above>=4?above:y}
  panel.style.left=Math.max(4,Math.min(x,w.width-p.width-4))+"px";
  panel.style.top=Math.max(4,Math.min(y,w.height-p.height-4))+"px";
 }
 function open(g,n,keyboard=false){
  const viewer=resourceViewer(n);if(signal.aborted||!g.isConnected||graph.nodes.get(n.id)!==n||!viewer?.quick||!can(n,"preview"))return;
  if(panel&&resourceId===n.id){cancelHide();if(keyboard){engaged=true;panel.querySelector(".graph-preview-expand")?.focus({preventScroll:true})}return}
  close();anchor=g;resourceId=n.id;engaged=keyboard;
  panel=el("section",null,"graph-media-preview");panel.setAttribute("role","region");panel.setAttribute("aria-label","Graph resource preview");
  const title=el("div",null,"graph-media-heading"),label=el("strong",n.label),dismiss=button("Close",()=>close(true));dismiss.setAttribute("aria-label","Close graph preview");
  title.append(label,dismiss);const media=el("div",null,"graph-media-body"),expand=button("Expand graph preview",()=>openPreviewDetails(n.id),"graph-preview-expand");
  panel.append(title,media,expand);wrap.append(panel);
  release=mountQuickContent(media,n,viewer);
  panel.addEventListener("pointerenter",cancelHide,{signal});
  panel.addEventListener("pointerleave",scheduleClose,{signal});
  panel.addEventListener("pointerdown",()=>{engaged=true;cancelHide()},{signal});
  panel.addEventListener("focusin",()=>{engaged=true;cancelHide()},{signal});
  panel.addEventListener("keydown",ev=>{if(ev.key==="Escape"){ev.preventDefault();ev.stopPropagation();close(true)}},{signal});
  panel.addEventListener("load",place,{capture:true,signal});panel.addEventListener("loadedmetadata",place,{capture:true,signal});
  place();if(keyboard)expand.focus({preventScroll:true});
 }
 function bind(g,n){
  if(!resourceViewer(n)?.quick||!can(n,"preview"))return;
  eligible.set(n.id,{g,n});g.setAttribute("aria-keyshortcuts","P");
  g.addEventListener("pointerenter",ev=>{if(ev.pointerType!=="mouse"||engaged||ev.buttons)return;cancelShow();cancelHide();showTimer=setTimeout(()=>{if(g.matches(":hover"))open(g,n)},420)},{signal});
  g.addEventListener("pointerleave",()=>{cancelShow();if(anchor===g)scheduleClose()},{signal});
 }
 document.addEventListener("pointerdown",ev=>{if(panel&&!panel.contains(ev.target)){close()}else if(!panel)cancelShow()},{signal,capture:true});
 document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&panel&&!ev.defaultPrevented){ev.preventDefault();ev.stopPropagation();close(panel.contains(document.activeElement))}},{signal,capture:true});
 return {bind,close,isOpen:()=>!!panel,canOpen:id=>eligible.has(id),openById:id=>{const entry=eligible.get(id);if(entry)open(entry.g,entry.n,true)},dispose:()=>{close();lifetime.abort();eligible.clear()}};
}
function appendQuickPreview(parent,n){
 const viewer=resourceViewer(n);if(!viewer?.quick||!can(n,"preview"))return;
 const panel=el("div",null,"resource-quick-preview"),show=button("Quick preview",()=>toggle(true)),body=el("div");body.hidden=true;show.setAttribute("aria-expanded","false");
 function toggle(open){
  releaseQuickPreview();body.replaceChildren();body.hidden=!open;show.setAttribute("aria-expanded",String(open));show.textContent=open?"Close quick preview":"Quick preview";
  if(!open)return;
  releaseQuickPreview=mountQuickContent(body,n,viewer);body.append(button("Expand preview",()=>openPreviewDetails(n.id)));
 }
 show.onclick=()=>toggle(body.hidden);panel.append(show,body);parent.append(panel);
 if(viewer.source==="published"&&viewer.kind==="image")toggle(true);
}
async function renderMaterial(s,n){
 const viewer=resourceViewer(n),file=n.local?localHandle(n):null;
 if(n.local){s.append(note("Local preview · session only · never uploaded"),button("Download local original",()=>downloadLocal(n)));if(!file){s.append(note("Select this file again to preview it."));return}if(!viewer){s.append(note(officeKind(n)?"Index the document to explore extracted content. Original formatting is not rendered.":"No safe built-in preview for this file format. Download and open with an appropriate local application."));return}}
 else s.append(el("p",n.item.rights,"muted"),anchor("Open original / download ↗",n.url,"card"));
 if(!viewer){s.append(note("No supported built-in preview. Open the original file."));return}
 if(viewer.kind==="pdf"){const f=el("iframe",null,"preview pdf");f.title=n.label;if(n.local)f.setAttribute("sandbox","");f.src=n.local?localPreviewURL(n):n.url;s.append(f,note("If your browser does not support embedded PDFs, use the original file."));return}
 if(viewer.kind==="video"||viewer.kind==="audio"){const media=mediaElement(n,viewer,localPreviewURL(n));s.append(media,note("Playback depends on your browser's supported codecs. No remote player or service is used."));return}
 if(viewer.kind==="image"){const v=el("div",null,"preview image-view"),im=mediaElement(n,viewer,n.local?localPreviewURL(n):n.url);const scale=el("input");scale.type="range";scale.min="25";scale.max="250";scale.value="100";scale.setAttribute("aria-label","Image zoom");scale.oninput=()=>{im.style.maxWidth="none";im.style.width=scale.value+"%"};const label=el("label","Zoom ","field");label.append(scale);v.append(im);s.append(label,v);if(n.local&&ollamaEnabled()&&["image/png","image/jpeg","image/webp"].includes(n.mime))renderVision(s,n,file);return}
 const preview=el("div","Loading preview…","preview");s.append(preview);const epoch=renderEpoch;
 try{const res=n.local?{text:await file.slice(0,MAX_PREVIEW).text(),truncated:file.size>MAX_PREVIEW}:await readBounded(n.url);if(epoch!==renderEpoch||!preview.isConnected)return;preview.replaceChildren();
  if(viewer.kind==="table"){const rows=csvRows(res.text),wrap=el("div",null,"table-wrap"),table=el("table",null,"data-table");for(let i=0;i<rows.length;i++){const tr=el("tr");for(const value of rows[i].slice(0,80))tr.append(el(i===0?"th":"td",value));table.append(tr)}wrap.append(table);preview.append(wrap,note("Preview up to 200 data rows and 80 columns. Download the original for the complete dataset."))}
  else{preview.append(el("pre",res.text,"text-preview"));if(n.format==="Markdown"||n.local)preview.prepend(note("Inert source preview; embedded scripts, markup and remote images are not executed."))}
  if(res.truncated)preview.append(note("Preview limited to 1 MiB. Open the original for all content."));
 }catch{if(preview.isConnected)preview.textContent="Preview unavailable. Open the original file."}
}
function renderVision(parent,n,file){
 const panel=el("details");panel.append(el("summary","Local AI image analysis"),note("Optional: sends this selected image and question to your trusted local Ollama daemon only. No hosted provider, automatic indexing, identity recognition or saved findings. Use a local-only vision model with cloud features disabled."));
 const model=el("input"),question=el("textarea"),output=el("pre","","text-preview");
 model.placeholder="Installed local vision model";model.setAttribute("aria-label","Vision model tag");question.placeholder="Describe visible features";question.value="Describe the visible content and identify uncertainties.";question.maxLength=500;question.setAttribute("aria-label","Image question");
 const cancel=button("Cancel image analysis",()=>visionController?.abort());cancel.disabled=true;
 const run=button("Analyze selected image",async()=>{
  if(visionController)return;
  if(!confirm("Send this selected local image (up to 4 MiB) and question to the local Ollama daemon? Verify cloud features are disabled."))return;
  const controller=new AbortController();visionController=controller;run.disabled=true;cancel.disabled=false;output.textContent="Analyzing locally…";
  const timer=setTimeout(()=>controller.abort(),90000);
  try{const result=await analyzeImage(file,model.value,question.value,{signal:controller.signal});if(panel.isConnected)output.textContent="Unreviewed model observation · "+model.value+"\n"+result}
  catch(e){if(panel.isConnected)output.textContent=controller.signal.aborted?"Cancelled or timed out":e.message}
  finally{clearTimeout(timer);if(visionController===controller)visionController=null;run.disabled=false;cancel.disabled=true}
 });
 panel.append(model,question,run,cancel,output);parent.append(panel)
}
function appendOperationComparison(parent,result){
 const grid=el("div",null,"compare-grid");
 for(const n of [result.left,result.right]){
  const box=el("div",null,"card");box.append(el("h3",n.label),el("small",n.type+(n.revision?" · "+n.revision:"")),el("p",n.description));
  const locator=n.excerpt?.locator||n.source?.locator||n.source?.url||n.url;
  if(locator)box.append(el("small",locator));
  if(n.assessment)info(box,"Assessment",n.assessment.assessment);
  if(n.excerpt)box.append(el("pre",n.excerpt.text,"text-preview quick-text"));
  box.append(button("Inspect resource",()=>openPreviewDetails(n.id)));grid.append(box);
 }
 parent.append(grid,heading("Direct indexed relationships"));
 if(!result.relationships.length)parent.append(note("No direct public relationship in the current index. This does not establish that the resources are unrelated."));
 for(const e of result.relationships){const box=el("div",null,"card");box.append(el("strong",e.predicate||e.type),el("p",e.source||"No additional source locator"),el("small",[e.origin,e.status,e.attribution].filter(Boolean).join(" · ")));parent.append(box)}
}
function renderCompare(){
 const c=state.compare,s=sheet("Historical comparison","Compare source-scoped definitions without overwriting or merging them.");
 if(!c){s.append(note("Select a discovery key or work and choose Compare."));return}
 if(c.type==="topic"){
  const n=graph.nodes.get(c.id);if(!n)return;
  s.append(heading(n.label),note("Shared discovery key: "+n.key+". These are distinct author/version definitions."));
  const g=el("div",null,"compare-grid");
  const arr=graph.neighbors(c.id,{historical:true}).filter(v=>v.node.type==="concept").map(v=>v.node).sort((a,b)=>a.record.published.localeCompare(b.record.published)||a.version.localeCompare(b.version));
  for(const v of arr){const box=el("div",null,"card");box.append(el("h3",v.label),el("small",v.record.version),el("p",v.description),el("small",v.source),button("Inspect",()=>openDetail(v.id)));g.append(box)}s.append(g)
 }else if(c.type==="work"){
  const vs=graph.versions(c.id),g=el("div",null,"compare-grid");
  for(const v of vs){const box=el("div",null,"card");box.append(el("h3",v.version),el("p",v.summary),el("small",v.concepts.length+" definitions · "+v.claims.length+" claims"),heading("Definitions"));for(const x of v.concepts)box.append(el("p",x.term+": "+x.definition));box.append(heading("Claims"));for(const x of v.claims)box.append(el("p",x.text));box.append(button("Open version",()=>openDetail(v.id)));g.append(box)}s.append(g)
 }
}
function collectCitation(n){
 try{
  const s=n.type==="source"?n.source:null,r=n.record;
  const url=n.external?providerSource(n):s?s.url:new URL("#node/"+encodeURIComponent(n.id),location.href).href;
  local=addCitation(local,{id:n.id,title:n.label,url,credit:n.external?PROVIDERS[n.provider].label:s?s.credit:r?.authors.map(a=>a.name).join(", "),
   license:n.external?n.license:s?s.rights:r?.license,revision:n.external?(n.revision?String(n.revision):""):s?s.edition:r?.version,
   retrieved:n.external?n.retrieved:s?s.accessed:new Date().toISOString(),locator:typeof n.source==="string"?n.source:"",context:n.external?n.scope:r?.title||s?.title||""});
  $("status").textContent=saveLocal()?"Citation added to private research workspace":"Citation collected; local storage unavailable";
 }catch(e){$("status").textContent=e.message}
}
function exportLocal(){
 const blob=new Blob([JSON.stringify({format:"nexus-research-v4",...local},null,2)],{type:"application/json"}),u=URL.createObjectURL(blob),a=anchor("Download",u);
 a.download="nexus-research.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)
}
function loadCanvas(c){
 const missing=missingExternal(c.state,id=>graph.nodes.has(id));
 change(restore(c.state));
 if(missing.length)$("status").textContent=missing.length+" external references not loaded. Reopen Research workspace and retrieve explicitly.";
}
async function recoverCanvas(c,feedback){
 const missing=missingExternal(c.state,id=>graph.nodes.has(id)).slice(0,10);
 const original=state;let ok=0,failed=0;
 feedback.textContent="Retrieving up to 10 public references…";
 for(const id of missing){try{graph.ingest(await expandProvider(id));ok++}catch{failed++}}
 if(state!==original||!feedback.isConnected)return;
 feedback.textContent=ok+" retrieved · "+failed+" unavailable. Load canvas to inspect available nodes.";
 if(ok){renderNotes();$("status").textContent=ok+" retrieved · "+failed+" unavailable. Load saved canvas to continue."}
}
function removeProposal(id){
 local=normalizeResearch({...local,relations:local.relations.filter(p=>p.id!==id)});
 graph.setPrivateRelations(local.relations);saveLocal();if(state.edge&&!graph.edges.has(state.edge))state.edge=null;render();
}
function editProposal(from,to,existing=null){
 const a=graph.nodes.get(from),b=graph.nodes.get(to);if(!a||!b||from===to||a.local||b.local)return;
 const dialog=el("dialog",null,"proposal-dialog"),form=el("form");form.method="dialog";
 form.append(heading(existing?"Edit private relationship":"Propose a private relationship"),note("Only your browser workspace stores this proposal. It is not published, assessed, or sent to external APIs."));
 const direction=field("Direction",[[from,a.label+" → "+b.label],[to,b.label+" → "+a.label]],from,()=>{});form.append(direction);
 const pred=field("Relationship",PRIVATE_PREDICATES.map(v=>[v,v]),existing?.predicate||PRIVATE_PREDICATES[0],()=>{});form.append(pred);
 const label=el("label","Why might these be connected?","field"),reason=el("textarea");reason.value=existing?.reason||"";reason.maxLength=2000;reason.required=true;reason.setAttribute("aria-label","Relationship reason");label.append(reason);form.append(label);
 const msg=el("p","","muted"),actions=el("div",null,"actions"),submit=el("button","Save private proposal","primary");submit.type="submit";actions.append(submit,button("Cancel",()=>dialog.close()));form.append(msg,actions);dialog.append(form);document.body.append(dialog);
 dialog.addEventListener("close",()=>dialog.remove(),{once:true});
 form.onsubmit=e=>{e.preventDefault();try{
  const first=direction.querySelector("select").value;
  local=putRelation(local,{id:existing?.id||"proposal-"+crypto.randomUUID(),from:first,to:first===from?to:from,predicate:pred.querySelector("select").value,reason:reason.value,created:existing?.created||new Date().toISOString(),...(existing?.evidence?.length?{evidence:existing.evidence,attribution:(existing.attribution||"AI proposal")+" · edited by user"}:{})});
  graph.setPrivateRelations(local.relations);const saved=saveLocal();dialog.close();
  if(state.view==="graph"){change({visible:[...new Set([from,to,...state.visible])].slice(0,LIMIT),hidden:state.hidden.filter(x=>x!==from&&x!==to),preview:null,trail:[],spotlight:false,isolate:false,origin:"",edge:null})}else render();
  $("status").textContent=saved?"Private proposal saved":"Proposal in memory; storage unavailable, export a backup";
 }catch(error){msg.textContent=error.message}};
 dialog.showModal();
}
function renderNotes(){
 const s=sheet("Research workspace","Private browser-local notes, citations and saved canvases. Nothing is submitted automatically.");
 const t=el("textarea",null,"notes");t.value=local.notes;t.setAttribute("aria-label","Private research notes");t.placeholder="Questions, assumptions, observations and research directions…";const saved=el("p","","muted");t.oninput=()=>{local.notes=t.value.slice(0,200000);saved.textContent=saveLocal()?"Saved in this browser":"Storage unavailable; export before leaving"};
 const actions=el("div",null,"actions");actions.append(button("Export research JSON",exportLocal),button("Explore pins",showPinned),button("Find path between two pins",pathPinned));
 const importInput=el("input");importInput.type="file";importInput.accept=".json,application/json";importInput.setAttribute("aria-label","Import research JSON");importInput.hidden=true;actions.append(button("Import research JSON",()=>importInput.click()),importInput);
 importInput.onchange=async()=>{const file=importInput.files?.[0];if(!file)return;try{if(file.size>1000000)throw Error("Research file too large");const next=decodeResearch(await file.text());if(!confirm("Replace this browser's current private notes, pins, citations, proposals, findings and saved canvases? Export first if needed."))return;local=next;graph.setPrivateRelations(local.relations);saveLocal();renderNotes()}catch(e){saved.textContent=e.message}};
 s.append(t,saved,actions,heading("Saved canvases"));
 const name=el("input");name.placeholder="Name this exploration";name.maxLength=80;name.setAttribute("aria-label","Canvas name");
 const save=button("Save current canvas",()=>{try{const title=name.value.trim();if(local.canvases.some(c=>c.name===title)&&!confirm("Replace saved canvas "+title+"?"))return;local=saveCanvas(local,title,state);saveLocal();renderNotes()}catch(e){saved.textContent=e.message}});
 const bar=el("div",null,"actions");bar.append(name,save);s.append(bar);
 for(const c of local.canvases){
  const card=el("div",null,"card"),missing=missingExternal(c.state,id=>graph.nodes.has(id)),status=el("p",missing.length?missing.length+" external references require retrieval":"All referenced nodes available in this session","muted");
  card.append(el("h3",c.name),el("small",(c.saved||"Saved") + " · "+c.state.visible.length+" root nodes"),status,button("Load canvas",()=>loadCanvas(c)));
  if(missing.length)card.append(button("Retrieve missing public references (up to 10)",async()=>{const b=card.querySelector("button:nth-of-type(2)");if(b)b.disabled=true;await recoverCanvas(c,status);if(b)b.disabled=false}));
  card.append(button("Remove canvas",()=>{local.canvases=local.canvases.filter(v=>v.name!==c.name);saveLocal();renderNotes()}));s.append(card)
 }
 if(!local.canvases.length)s.append(note("Save an exploration to retain its nodes, positions, camera, filters and expansion state. External data itself is not copied."));
 s.append(heading("Accepted investigation findings"),note("Retained findings remain unreviewed. Source identities and inspected locators are preserved; external content is not mirrored."));
 for(const f of local.findings){const card=el("div",null,"card");card.append(el("h3",f.goal),el("small",f.model+" · "+f.created+" · unreviewed"),el("p",f.finding));
 if(f.parentId){const parent=local.findings.find(v=>v.id===f.parentId);card.append(el("small","Follow-up to: "+(parent?.goal||"Removed or unavailable finding")))}
 const children=local.findings.filter(v=>v.parentId===f.id);if(children.length)card.append(el("small",children.length+" retained follow-up"+(children.length===1?"":"s")));
 for(const ref of f.sources){const n=graph.nodes.get(ref.id);if(publicNode(n))card.append(nodeRow(n,()=>openDetail(ref.id)));else card.append(el("p",ref.label||ref.id));card.append(el("small",[ref.revision,ref.locator].filter(Boolean).join(" · ")));
 if(!n&&parseExternal(ref.id))card.append(button("Retrieve public reference",()=>{openDiscovery();discovery.recover=ref.id;renderDiscovery()}))}
 appendFindingContinuation(card,f);
 card.append(button("Explore finding sources",()=>projectRetainedFinding(f.id)),button("Remove finding",()=>{local=normalizeResearch({...local,findings:local.findings.filter(v=>v.id!==f.id)});saveLocal();renderNotes()}));s.append(card)}
 s.append(heading("Private proposed relationships"),note("Select two nodes with Ctrl-click, then use Propose private relationship in the context menu or inspector."));
 for(const p of local.relations){const c=el("div",null,"card"),a=graph.nodes.get(p.from),b=graph.nodes.get(p.to);
 c.append(el("h3",(a?.label||p.from)+" → "+(b?.label||p.to)),el("small",p.predicate+" · private, unreviewed"+(p.attribution?" · "+p.attribution:"")),el("p",p.reason));
 for(const ref of p.evidence||[]){const n=graph.nodes.get(ref.id);if(n)c.append(nodeRow(n,()=>openDetail(ref.id)));else c.append(el("small",ref.id));c.append(el("small",[ref.revision,ref.locator].filter(Boolean).join(" · ")))}
 if(a&&b)c.append(button("Edit proposal",()=>editProposal(p.from,p.to,p)),button("Explore proposal",()=>change({view:"graph",scope:null,drillStack:[],visible:[p.from,p.to],expanded:[],preview:null,trail:[],spotlight:false,selected:p.from,focus:p.from,positions:[],camera:null,hidden:[],hiddenEdges:[],isolate:false,origin:"private"})));
 for(const id of [p.from,p.to].filter(id=>!graph.nodes.has(id)&&parseExternal(id)))c.append(button("Retrieve "+id,()=>{openDiscovery();discovery.recover=id;renderDiscovery()}));
 c.append(button("Remove proposal",()=>removeProposal(p.id)));s.append(c)}
 s.append(heading("Collected citations"));
 for(const c of local.citations){const card=el("div",null,"card");const a=anchor(c.title,c.url);a.target="_blank";a.rel="noopener noreferrer";card.append(a,el("p",citationText(c),"muted"),button("Copy citation",()=>copyText(citationText(c))),button("Remove citation",()=>{local.citations=local.citations.filter(v=>v!==c);saveLocal();renderNotes()}));s.append(card)}
 if(!local.citations.length)s.append(note("Use Collect citation on a publication, claim, source or external node to retain its public reference, edition and attribution."));
 s.append(heading("Pinned nodes"));
 for(const n of nodes(local.pins)){const c=el("div",null,"card");c.append(nodeRow(n),button("Remove pin",()=>{pin(n.id);renderNotes()}));s.append(c)}
 for(const id of local.pins.filter(id=>!graph.nodes.has(id)&&parseExternal(id))){const c=el("div",null,"card");c.append(el("p",id),button("Retrieve external reference",()=>{openDiscovery();discovery.recover=id;renderDiscovery()}));s.append(c)}
 if(!local.pins.length)s.append(note("Pin nodes from their inspector or context menu. Ctrl-click selects multiple nodes."));
 s.append(note("Local storage is device-specific, not encrypted or synchronized. Export your work for backups. Do not store confidential material on a shared device."));
}
function renderSubmit(){
 const s=sheet("Send us your rabbit hole.","No account, no pull request, no academic affiliation required.");
 const c=el("div",null,"card");c.append(sub("Email submission"),heading("superior.mi.labs@gmail.com"),el("p","Subject: [Backyard Theorists] Submission"),anchor("Open email draft ↗","mailto:superior.mi.labs@gmail.com?subject=%5BBackyard%20Theorists%5D%20Submission","primary card"));s.append(c,heading("What to include"),el("p","Title, public author name(s), category, summary, references, attachments or ZIP, rights and license information for every file, and consent to AI-assisted processing. For updates, include the existing work link and version. Optional: public author biography, interests and links, for editorial review."),heading("What happens next"));
 for(const x of ["01 · Email your material","02 · Private AI-assisted extraction and editorial review","03 · Review and approve the proposed public package","04 · Publication, version link and indexed connections"])s.append(el("div",x,"card"));
 s.append(note("Only submit material you have the right to share. Do not send confidential or patent-sensitive material. Public Git history can persist. AI may misinterpret content; approval is required before publication."),button("Read publication and rights policy",()=>change({view:"policy"})))
}
async function renderPolicy(){const s=sheet("Publication policy","Independent work, clear responsibility."),p=el("p","Loading policy…","text-preview");s.append(p);try{const r=await fetch("policy.txt");if(!r.ok)throw Error();p.textContent=await r.text()}catch{p.textContent="Policy unavailable. Contact superior.mi.labs@gmail.com before submitting."}}
function closeMenu(){if(menu){menu.remove();menu=null}}
function copyText(s){if(!navigator.clipboard){$("status").textContent="Clipboard unavailable";return}navigator.clipboard.writeText(s).then(()=>{$("status").textContent="Copied link"},()=>{$("status").textContent="Clipboard unavailable"})}
function openMenu(id,edgeId,x,y){
 closeMenu();const opener=document.activeElement;const n=graph.nodes.get(id),e=graph.edges.get(edgeId),ids=n&&state.multi.includes(id)?state.multi:n?[id]:state.multi;
 const m=el("div",null,"context-menu");m.setAttribute("role","menu");m.append(sub(n?compact(n.label,38):e?(e.predicate||REL[e.type]?.label):"Canvas actions"));
 const action=(label,fn)=>{const b=button(label,()=>{closeMenu();fn()});b.setAttribute("role","menuitem");m.append(b)};
 if(n){action("Preview relationships",()=>selectNode(id));action(n.type==="local-folder"?"Drill into folder":n.type==="local-file"&&n.contentIndexed?"Drill into sections":n.external&&["repository","directory"].includes(n.resourceKind)?"Drill into repository contents":"Drill into neighborhood",()=>navigateResource("drilldown",id));action("Focus on node",()=>navigateResource("focus",id));action("Expand relationships",()=>navigateResource("expand",id));if(state.expanded.includes(id))action("Collapse branch",()=>collapse(id));if(can(n,"retrieve"))action(n.resourceKind==="file"?"Retrieve file preview":"Retrieve provider relationships",()=>retrieve(id));if(can(n,"open-source"))action("Open original source",()=>{const url=n.external?providerSource(n):n.source?.url;if(url)window.open(url,"_blank","noopener,noreferrer")});if(canIndex(n)&&!n.contentIndexed)action(n.format==="PDF"?"Index PDF text":officeKind(n)==="xlsx"?"Index workbook cells":transcriptKind(n)?"Index caption cues":officeKind(n)?"Index Office text":"Index text content",()=>indexFile(n));action("Inspect details",()=>navigateResource("inspect",id));if(can(n,"collect-citation"))action("Collect citation",()=>collectCitation(n));if(can(n,"discover")){action("Discover related knowledge",()=>openDiscovery(n.label));action(local.pins.includes(id)?"Unpin node":"Pin node",()=>pin(id));action("Copy node link",()=>copyText(new URL("#node/"+encodeURIComponent(id),location.href).href));}action("Hide from canvas",()=>change({hidden:[...new Set([...state.hidden,...ids])],preview:null,trail:[],spotlight:false}));}
 else if(e){action("Inspect relationship",()=>selectEdge(edgeId));if(e.origin==="private")action("Edit private proposal",()=>editProposal(e.from,e.to,local.relations.find(p=>p.id===e.privateId)));action("Explore both endpoints",()=>change({visible:[...new Set([...state.visible,e.from,e.to])].slice(0,LIMIT),preview:null,trail:[],spotlight:false}));action("Hide relationship",()=>change({hiddenEdges:[...state.hiddenEdges,edgeId]}))}
 else{action("Discover knowledge",()=>openDiscovery());action("Save research canvas",()=>change({view:"notes"}));action("Fit graph",()=>{state.camera=null;renderGraph()});if(state.drillStack.length)action("Return to parent canvas",()=>returnDrill());action("Clear preview and selection",clearPreview);action("Restore hidden",()=>change({hidden:[],hiddenEdges:[]}));action("Previous exploration",()=>{if(step>0)history.back()})}
 if(ids.length>1){if(!ids.some(isLocalId))action("Pin selected ("+ids.length+")",()=>{local.pins=[...new Set([...local.pins,...ids])].slice(-LIMIT);saveLocal();render()});action("Isolate selected",()=>change({scope:null,drillStack:[],visible:ids,expanded:[],preview:null,trail:[],focus:ids[0],selected:ids[0],camera:null,spotlight:false,isolate:false,hidden:graphView().visible.filter(v=>!ids.includes(v))}));if(ids.length===2&&!ids.some(isLocalId)){action("Propose private relationship",()=>editProposal(ids[0],ids[1]));}if(ids.length===2)action("Find path between selected",()=>{const p=graph.path(...ids,{historical:state.historical,origin:state.origin});if(!p||p.length>LIMIT){$("status").textContent="No bounded path in retrieved knowledge";return}change({scope:null,drillStack:[],visible:p,expanded:[],preview:null,trail:[],multi:[],focus:p[0],selected:p[0],camera:null,spotlight:false,hidden:[],hiddenEdges:[],isolate:false})})}
 document.body.append(m);menu=m;const b=m.getBoundingClientRect();m.style.left=Math.max(4,Math.min(x,innerWidth-b.width-4))+"px";m.style.top=Math.max(4,Math.min(y,innerHeight-b.height-4))+"px";m.querySelector("button")?.focus();
 m.onkeydown=e=>{const bs=[...m.querySelectorAll("button")],i=bs.indexOf(document.activeElement);if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();bs[(i+(e.key==="ArrowDown"?1:-1)+bs.length)%bs.length]?.focus()}else if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeMenu();if(opener?.isConnected)opener.focus({preventScroll:true})}}
}
function cancelDiscovery(refresh=true){
 if(!discovery.busy)return;discovery.controller?.abort();discovery.controller=null;discovery.epoch++;discovery.busy=false;discovery.status="Search cancelled. No results added.";if(refresh)refreshDiscoveryControls();
}
function openDiscovery(query=""){if(query&&query.slice(0,120)!==discovery.query){cancelDiscovery();discovery.query=query.slice(0,120);discovery.results=[];discovery.executedQuery="";discovery.status=""}discovery.recover=null;change({view:"discover"})}
async function runDiscovery(){
 const q=discovery.query.trim(),providers=discoveryParameters(discovery.providers).properties.provider.enum;if(!q||!providers.length||discovery.busy)return;
 const epoch=++discovery.epoch,controller=new AbortController();discovery.controller=controller;discovery.busy=true;discovery.results=[];discovery.executedQuery=q;discovery.status="Searching selected public providers…";refreshDiscoveryControls();
 const results=await Promise.all(providers.map(async provider=>{try{return {provider,nodes:await searchCandidates({provider,query:q},{providers,signal:controller.signal})}}catch(e){return {provider,error:e.message||"Unavailable",nodes:[]}}}));
 if(epoch!==discovery.epoch||controller.signal.aborted)return;discovery.controller=null;discovery.busy=false;discovery.results=results;discovery.status=results.reduce((n,r)=>n+(r.nodes?.length||0),0)+" candidates · "+results.filter(r=>r.error).length+" unavailable providers";refreshDiscoveryControls();
}
function adoptDiscoveryResults(provider=null){
 if(discovery.busy||!discovery.executedQuery)return;
 const candidates=discoveryCollection(discovery.results,{provider});
 if(!candidates.length)return;
 try{
  graph.ingest({nodes:candidates,edges:[]});
  const ids=candidates.map(n=>n.id),id=retainOperation({kind:"search",query:discovery.executedQuery,providers:provider?[provider]:discovery.results.map(r=>r.provider),ids,epoch:discovery.epoch});
  graphOperation=null;
  change({resultCollection:id,view:"graph",scope:null,drillStack:[],visible:ids,focus:null,selected:null,edge:null,expanded:[],preview:null,trail:[],multi:[],hidden:[],hiddenEdges:[],positions:[],camera:null,spotlight:false,isolate:false,query:"",category:"",collection:"",type:"",origin:"",lens:"Explorer",historical:true});
 }catch(e){discovery.status=e.message;refreshDiscoveryControls()}
}
function addExternal(n){try{graph.ingest({nodes:[n],edges:[]});change({view:"graph",scope:null,drillStack:[],visible:[...new Set([n.id,...state.visible])].slice(0,LIMIT),selected:n.id,preview:n.id,trail:[],edge:null,isolate:false,collection:"",type:"",query:"",spotlight:true,hidden:state.hidden.filter(x=>x!==n.id)})}catch(e){$("status").textContent=e.message}}
async function resolveLink(n){
 const original=state;try{const resolved=await resolvePublicUrl(n.url);
 if(state!==original)return;
 if(resolved.id===n.id){$("status").textContent="No registered API for this URL. Open the original website in your browser.";return}
 graph.ingest({nodes:[resolved],edges:[{from:n.id,to:resolved.id,type:"external-link",origin:"external",predicate:"Resolved public locator",source:n.url,attribution:"Explicit API URL resolution",status:"provider-reported"}]});
 if(state===original){change({view:"graph",scope:null,drillStack:[],visible:[...new Set([n.id,resolved.id,...state.visible])].slice(0,LIMIT),selected:resolved.id,preview:resolved.id,trail:[],edge:null,isolate:false,collection:"",type:"",query:"",spotlight:true});$("status").textContent="Public locator resolved to provider identity."}
 }catch(e){if(state===original)$("status").textContent="URL resolution failed: "+e.message}
}
async function retrieve(id,{preparation=false}={}){
 if(externalBusy.has(id))return;
 if(preparation&&(!investigationVisible()||investigation.controller||!contextualPreparation(graph,currentInvestigationIds()).some(v=>v.id===id&&v.action==="retrieve")))return;
 const original=state,context=investigation.contextIds;
 externalBusy.add(id);
 if(preparation)renderInvestigation();
 $("status").textContent="Retrieving provider relationships…";
 try{const b=await expandProvider(id);graph.ingest(b);externalBusy.delete(id);
  // A late response may update the public session cache, never hijack another exploration.
  if(state===original&&(!preparation||(investigationVisible()&&investigation.contextIds===context))){
   const n=graph.nodes.get(id);
   if(preparation)render();
   else if(state.view==="discover"){addExternal(n)}else if(state.view==="graph"){change({resultCollection:state.resultCollection,visible:[...new Set([id,...state.visible])].slice(0,LIMIT),expanded:[...new Set([...state.expanded,id])].slice(-LIMIT),preview:id,selected:id,hidden:state.hidden.filter(x=>x!==id),spotlight:true},{replace:false})}else render();
   $("status").textContent="Retrieved "+b.nodes.length+" nodes · "+b.edges.length+" provider links"+(b.truncated?" · bounded subset; original source has more":"");
  }
 }catch(e){if(state===original&&(!preparation||(investigationVisible()&&investigation.contextIds===context)))$("status").textContent="External retrieval failed: "+e.message}
 finally{
  externalBusy.delete(id);
  if(preparation&&investigationVisible()&&!investigation.controller&&currentInvestigationIds().includes(id))renderInvestigation();
 }
}
// Both discovery presentations share one explicit URL resolution and adoption path.
function publicUrlForm({compact=false}={}){
 const section=el("div"),urlForm=el("form"),url=el("input"),urlStatus=el("p","","muted"),urlSubmit=el("button","Explore public URL","primary");
 url.type="url";url.required=true;url.maxLength=400;url.placeholder="https://github.com/owner/repository or public website";url.setAttribute("aria-label","Public website URL");urlSubmit.type="submit";urlStatus.setAttribute("role","status");
 urlForm.append(url,urlSubmit,urlStatus);
 urlForm.onsubmit=async e=>{
  e.preventDefault();if(urlSubmit.disabled)return;
  const original=state,active=()=>state===original&&urlForm.isConnected&&(!compact||graphOperation==="search");
  urlSubmit.disabled=true;url.disabled=true;urlStatus.textContent="Resolving public resource…";
  try{const n=await resolvePublicUrl(url.value);if(active()){if(compact){cancelDiscovery(false);graphOperation=null}addExternal(n)}}
  catch(err){if(active())urlStatus.textContent=err.message}
  finally{urlSubmit.disabled=false;url.disabled=false}
 };
 const guidance="Public URLs only. Supported wiki, DOI, GBIF species, Open Library work/author, Europe PMC article, TVmaze API show/season/episode, D&D 2014 API resource and GitHub repository URLs resolve through registered APIs. YouTube video URLs are normalized to video IDs without a network request; metadata and playback are explicit. GitHub file and directory links must specify a full commit SHA; retrieve their contents separately. Other HTTPS links become link-only nodes, with no automatic fetch. Public references may be saved or exported; do not enter private or token-bearing links.";
 section.append(compact?el("h3","Explore a public URL"):heading("Explore a website or repository"),note(compact?"Enter a public URL to add it to this canvas. Unsupported sites remain link-only. Never enter private or token-bearing links.":guidance),urlForm);return section;
}
function renderDiscovery(){
 const s=sheet("Discover external knowledge","Search public providers explicitly. Results stay in this browser session; nothing is added to the published catalog.");
 s.append(note("Your search terms are sent to selected providers. Do not send private research or confidential information. External results may be incomplete, disputed or unavailable."),publicUrlForm());
 if(discovery.recover){const id=discovery.recover;s.append(button("Retrieve saved external reference: "+id,()=>retrieve(id)))}
 const controls=el("div");controls.id="discovery-controls";s.append(controls);refreshDiscoveryControls();
}
function refreshDiscoveryControls(){
 const s=$("discovery-controls");if(!s||s.closest("[hidden]"))return;
 const compact=s.dataset.compact==="true",active=document.activeElement,restoreFocus=s.contains(active),role=active?.getAttribute("data-discovery-focus");
 s.replaceChildren();
 const f=el("form"),input=el("input");input.type="search";input.placeholder="Search a topic, character, item or concept";input.setAttribute("aria-label","External search");input.dataset.discoveryFocus="query";input.required=true;input.disabled=discovery.busy;input.maxLength=discoveryParameters(discovery.providers).properties.query.maxLength;input.value=discovery.query;input.oninput=()=>{discovery.query=input.value};input.style.width="100%";f.append(input);
 const providerGrid=el("div",null,"provider-grid");for(const [id,p] of Object.entries(PROVIDERS)){if(!providerOperations(id).includes("search"))continue;const c=el("div",null,"card"),choice=check(p.label,discovery.providers.includes(id),v=>{discovery.providers=v?[...new Set([...discovery.providers,id])]:discovery.providers.filter(x=>x!==id)});choice.querySelector("input").disabled=discovery.busy;c.append(choice,el("small",p.scope+" · "+p.license));providerGrid.append(c)}
 if(compact){const choices=el("details");choices.append(el("summary","Select public providers"),providerGrid);f.append(choices)}else f.append(providerGrid);
 const submit=el("button",discovery.busy?"Searching…":"Search selected providers","primary");submit.type="submit";submit.dataset.discoveryFocus="submit";submit.disabled=discovery.busy;f.append(submit);f.onsubmit=e=>{e.preventDefault();runDiscovery()};
 if(discovery.busy){const cancel=button("Cancel search",()=>cancelDiscovery());cancel.dataset.discoveryFocus="cancel";f.append(cancel)}s.append(f);
 const status=el("p",discovery.status,"muted");status.setAttribute("role","status");s.append(status);
 if(discovery.executedQuery&&discovery.results.length)s.append(el("small","Results for: "+discovery.executedQuery));
 const count=discoveryCollection(discovery.results).length;if(!discovery.busy&&count)s.append(button("Explore all results on canvas ("+count+")",()=>adoptDiscoveryResults()));
 for(const result of discovery.results){s.append(heading(PROVIDERS[result.provider].label));if(result.error){s.append(note("Provider unavailable: "+result.error));continue}if(!result.nodes.length)s.append(el("p","No results.","muted"));else if(result.nodes.length>1)s.append(button("Explore "+PROVIDERS[result.provider].label+" results",()=>adoptDiscoveryResults(result.provider)));for(const n of result.nodes){const c=el("div",null,"card");c.append(el("h3",n.label),el("p",n.description,"muted"),button("Add to canvas",()=>{if(compact){graphOperation=null}addExternal(n)}),el("small",n.license));s.append(c)}}
 if(restoreFocus){const next=[...s.querySelectorAll("[data-discovery-focus]")].find(n=>n.dataset.discoveryFocus===role&&!n.disabled)||s.querySelector(discovery.busy?'[data-discovery-focus="cancel"]':'[data-discovery-focus="submit"]');next?.focus({preventScroll:true})}
}

function appendIndexAction(parent,n){
 if(!canIndex(n)&&!derivedKind(n))return;
 const indexed=graph.graphSections(n.id);
 if(n.contentIndexed){parent.append(note(indexed.length+" indexed sections · "+n.contentBytes+" input bytes"+(n.contentPages?" · "+n.contentPages+(n.derivedEngine?" OCR pages processed":" PDF pages total"):"")+(n.contentTruncated?" · partial index":"")+(n.derivedEngine?" · unreviewed "+n.derivedEngine+" output":"")),button("Explore document sections",()=>drillResource(n)))}
 else if(canIndex(n)){const b=button(indexBusy.has(n.id)?"Indexing…":n.format==="PDF"?"Index PDF text":officeKind(n)==="xlsx"?"Index workbook cells":transcriptKind(n)?"Index caption cues":officeKind(n)?"Index Office text":"Index text content",()=>indexFile(n));b.disabled=indexBusy.has(n.id);parent.append(b,el("small","Explicit local indexing. "+contentBudget(n)))}
 if(derivedKind(n)&&!indexed.length){
  const input=el("input");input.type="file";input.accept=".json,application/json";input.hidden=true;input.setAttribute("aria-label","Attach derived content package");
  const b=button(indexBusy.has(n.id)?"Indexing…":"Attach offline "+(derivedKind(n)==="ocr"?"OCR":"transcript")+" package",()=>input.click());b.disabled=indexBusy.has(n.id);
  input.onchange=async()=>{const f=input.files?.[0];input.value="";if(!f||indexBusy.has(n.id))return;indexBusy.add(n.id);b.disabled=true;const original=state;
   try{const result=await readDerived(localHandle(n),f,n);if(graph.nodes.get(n.id)!==n)return;const items=graph.ingestSections(n.id,result);if(state===original){render();$("status").textContent=items.length+" unreviewed derived sections attached."}}
   catch(e){if(state===original)$("status").textContent=e.message}
   finally{indexBusy.delete(n.id);if(state===original){b.disabled=false;renderDetails()}}};
  parent.append(b,input,note("Import the JSON package generated by the optional offline helper. The original source SHA-256 must match. Generated text is unreviewed; no automatic execution or upload. See repository setup documentation."));
 }
}
async function indexFile(n){
 if(!canIndex(n)||indexBusy.has(n.id))return;
 if(n.contentIndexed){drillResource(n);return}
 indexBusy.add(n.id);$("status").textContent="Indexing selected text locally…";const original=state;
 try{const result=await extractContent(localHandle(n),n);if(graph.nodes.get(n.id)!==n)return;
 const items=graph.ingestSections(n.id,result);if(state===original){render();$("status").textContent=(items.length?items.length+" sections indexed":(n.format==="PDF"?"No extractable text found; scanned pages may require OCR":"No supported text found in the selected document parts"))+(result.truncated?" · partial index":"")+". Search their content locally or drill into the document."}}
 catch(e){if(state===original)$("status").textContent=e.message}
 finally{indexBusy.delete(n.id);if(state===original)renderDetails()}
}
function appendContentSummary(parent,n){
 const matches=graph.contentMatches(n.id);
 parent.append(heading("Reference mentions"),note("Extracted locators and exact label matches are discovery aids only. No links are fetched or interpreted as verified evidence."));
 if(n.references?.length){for(const r of n.references)parent.append(el("p",r.value+" · offset "+(n.start+r.offset),"muted"))}
 else parent.append(el("p","No URL or DOI mentions found.","muted"));
 if(matches.references.length){parent.append(sub("Already indexed source matches"));for(const m of matches.references)parent.append(nodeRow(graph.nodes.get(m.id),()=>openDetail(m.id)));
 parent.append(button("Connect exact source mentions",()=>{const count=graph.linkContentReferences(n.id);render();$("status").textContent=count+" session-private reference matches linked. Not evidence."}))}
 if(matches.terms.length){parent.append(sub("Possible connections · literal label matches"));for(const m of matches.terms){const row=el("div",null,"card");row.append(nodeRow(graph.nodes.get(m.id),()=>openDetail(m.id)),el("small","Matched “"+m.match+"” at offset "+(n.start+m.offset)));parent.append(row)}}
 else parent.append(el("p","No matching public concept labels in the currently retrieved graph.","muted"));
 parent.append(heading("Related local documents"),note("Candidates use shared reference locators and literal terms across explicitly indexed files. They are not verified semantic relationships."));
 for(const m of matches.documents){const target=graph.nodes.get(m.id),file=graph.nodes.get(target.parent),card=el("div",null,"card");
  card.append(nodeRow(target,()=>openDetail(target.id)),el("small",file.label+" · "+target.description));
  if(m.refs.length)card.append(el("p","Shared locators: "+m.refs.join(", ")));
  if(m.terms.length)card.append(el("p","Shared terms: "+m.terms.join(", ")));
  card.append(button("Connect shared content",()=>{try{graph.linkSharedContent(n.id,target.id);render();$("status").textContent="Session-private association added. Not evidence."}catch(e){$("status").textContent=e.message}}));parent.append(card)}
 if(!matches.documents.length)parent.append(el("p","Index additional local files to discover cross-document candidates.","muted"));
}
function loadRemembered(record,file){
 if(localSets.has(record.id))return;
 const batch=localCollection([file],{collection:record.id});graph.ingestLocal(batch);localSets.set(batch.collection,batch);
}
async function renderRemembered(container){
 const status=el("p","","muted");container.append(status);
 let busy=false;
 const report=async fn=>{if(busy)return;busy=true;const controls=[...container.querySelectorAll("button,input")];for(const c of controls)c.disabled=true;
 try{await fn();if(container.isConnected&&state.view==="local")renderLocal()}catch(e){if(container.isConnected)status.textContent=e.message}finally{busy=false;for(const c of controls)c.disabled=false}};
 const picker=el("input");picker.type="file";picker.hidden=true;picker.setAttribute("aria-label","Remember local file reference");
 picker.onchange=()=>{const file=picker.files?.[0];if(file)report(async()=>{const record=await rememberFile(file);loadRemembered(record,file)});picker.value=""};
 container.append(button("Remember file version",()=>picker.click()),picker);
 if(supportsHandles())container.append(button("Remember read-only file handle",()=>report(async()=>{const [handle]=await globalThis.showOpenFilePicker({multiple:false});const file=await handle.getFile(),record=await rememberFile(file,handle);loadRemembered(record,file)})));
 container.append(note("Remembered references store a content fingerprint and opaque identity in this browser, not file bytes or names. Re-select the exact file after reload. Persistent native handles are enabled only on explicitly configured dedicated origins; shared GitHub Pages uses re-selection."));
 try{
  const records=await listReferences();if(!container.isConnected)return;
  for(const [i,record] of records.entries()){
   const c=el("div",null,"card"),input=el("input");input.type="file";input.hidden=true;input.setAttribute("aria-label","Restore remembered reference "+(i+1));
   input.onchange=()=>{const file=input.files?.[0];if(file)report(async()=>{await verifyReference(record,file);loadRemembered(record,file)});input.value=""};
   c.append(el("h3","Remembered reference "+(i+1)),el("small",record.size.toLocaleString()+" bytes · SHA-256 "+record.digest.slice(0,12)+"…"),el("p",localSets.has(record.id)?"Loaded in this session":"Not loaded","muted"));
   if(!localSets.has(record.id)){c.append(button("Re-select exact file",()=>input.click()),input);if(record.handle)c.append(button("Reopen read-only handle",()=>report(async()=>loadRemembered(record,await reopenHandle(record)))))}
   c.append(button("Forget reference",()=>report(async()=>{await forgetReference(record.id);if(localSets.has(record.id)){removeCollection(record.id)}})));container.append(c)
  }
  if(!records.length)container.append(note("No remembered references."));
 }catch(e){if(container.isConnected)status.textContent="Reference storage unavailable: "+e.message}
}
let privateRun=null,accountUI={code:"",limit:10,busy:false,message:"",collection:null};
function clearPrivateRun(){privateRun?.controller?.abort();privateRun=null}
function removeCollection(id){clearPrivateRun();graph.removeLocal(id);localSets.delete(id);privateHistory.clear();if(accountUI.collection===id)accountUI.collection=null}
function renderLiveAccount(parent){
 if(!connectorImportEnabled())return;
 const panel=el("details");panel.append(el("summary","Live account metadata (local companion)"),note("Start the local companion with a Desktop OAuth client and confirm the exact account in the terminal. Pairing code stays in memory. Up to five explicit refreshes in 15 minutes; no message bodies, writes or automatic polling."));
 const code=el("input"),limit=el("input"),status=el("p",accountUI.message,"muted");code.type="password";code.autocomplete="off";code.value=accountUI.code;code.setAttribute("aria-label","Account pairing code");code.oninput=()=>accountUI.code=code.value;limit.type="number";limit.min="1";limit.max="20";limit.value=accountUI.limit;limit.setAttribute("aria-label","Account refresh limit");limit.oninput=()=>accountUI.limit=Number(limit.value);
 const run=async action=>{
  if(accountUI.busy)return;
  if(!accountUI.code.trim()){status.textContent="Enter the terminal pairing code.";return}
  if(!confirm(action==="refresh"?"Retrieve bounded metadata from the account confirmed in your terminal?":"Disconnect the paired account and remove its loaded collection?"))return;
  accountUI.busy=true;code.disabled=limit.disabled=refresh.disabled=disconnect.disabled=true;const original=state,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),90000);
  try{const b=await accountAction(accountUI.code,action,accountUI.limit,{signal:controller.signal});
   if(action==="disconnect"){if(accountUI.collection)removeCollection(accountUI.collection);accountUI.code="";accountUI.message="Disconnected. Revoke Google consent separately if desired."}
   else if(state===original&&panel.isConnected){graph.ingestLocal(b);if(accountUI.collection)removeCollection(accountUI.collection);localSets.set(b.collection,b);accountUI.collection=b.collection;accountUI.message="Account metadata refreshed."}
  }catch(e){accountUI.message=e.message}
  finally{clearTimeout(timer);accountUI.busy=false;if(state.view==="local")renderLocal()}
 };
 const refresh=button("Refresh authorized metadata",()=>run("refresh")),disconnect=button("Disconnect authorized account",()=>run("disconnect"));
 code.disabled=limit.disabled=refresh.disabled=disconnect.disabled=accountUI.busy;panel.open=!!accountUI.code||!!accountUI.message;panel.append(code,limit,refresh,disconnect,status);parent.append(panel)
}
function renderPrivateRun(parent){
 const p=privateRun;if(!p)return;
 const panel=el("div",null,"card");panel.append(heading("Private local investigation"),note("Selected collection only. Indexed sections and metadata may be sent to a trusted local Ollama daemon. Disable cloud features and use a locally installed model. Nothing is retained, exported, sent to hosted providers or used for external actions."));
 const goal=el("textarea"),tag=el("input"),status=el("p",p.result?.status||"Ready","muted");goal.value=p.goal;goal.maxLength=500;goal.setAttribute("aria-label","Private investigation question");goal.oninput=()=>p.goal=goal.value;tag.value=p.tag;tag.setAttribute("aria-label","Private local model tag");tag.placeholder="Installed local model";tag.oninput=()=>p.tag=tag.value;
 const start=button("Start private investigation",async()=>{
  if(p.controller)return;
  if(!p.goal.trim()||!p.tag.trim()){status.textContent="Enter a question and installed local model tag.";return}
  if(!confirm("Allow this local-only model to inspect metadata and indexed text in this selected collection? Verify your Ollama daemon is offline or has cloud features disabled."))return;
  const controller=new AbortController();p.controller=controller;p.result=null;p.trace=[];renderLocal();
  try{p.result=await investigate({graph,model:ollamaModel(p.tag,{privateOnly:true}),goal:p.goal,scope:privateScope(graph,p.collection),mode:"researcher",signal:controller.signal,onEvent:e=>{p.trace.push(e);if(privateRun===p&&state.view==="local")renderLocal()}})}
  catch(e){p.result={status:e.message}}
  finally{p.controller=null;if(privateRun===p&&state.view==="local")renderLocal()}
 });
 goal.disabled=tag.disabled=start.disabled=!!p.controller;
 const cancel=button("Cancel private investigation",()=>p.controller?.abort());cancel.disabled=!p.controller;
 panel.append(goal,tag,start,cancel,button("Clear private investigation",()=>{clearPrivateRun();renderLocal()}),status);
 for(const e of p.trace){const d=el("details");d.append(el("summary",e.step+" · "+e.name),el("pre",JSON.stringify(e.result,null,2),"text-preview"));panel.append(d)}
 if(p.result?.finding)panel.append(heading("Unreviewed private finding"),el("p",p.result.finding),el("pre",JSON.stringify(p.result.sources,null,2),"text-preview"));
 parent.append(panel)
}
function appendSelectedTextCapture(parent){
 if(!connectorImportEnabled())return;
 const panel=el("details"),form=el("form"),label=el("input"),body=el("textarea"),status=el("p","","muted");
 panel.append(el("summary","Capture selected text"),note("Paste content you have explicitly selected. This creates a session-private text resource with a user-supplied source label, not verified browser metadata. No clipboard access, site requests or automatic indexing."));
 label.required=true;label.maxLength=180;label.placeholder="Source label (e.g. article title)";label.setAttribute("aria-label","Selected text source label");label.autocomplete="off";
 body.required=true;body.maxLength=CONTENT_BYTES;body.placeholder="Paste selected text here";body.setAttribute("aria-label","Selected source text");body.autocomplete="off";body.spellcheck=false;
 const submit=el("button","Add private text capture","primary");submit.type="submit";status.setAttribute("role","status");
 form.append(label,body,submit,status);form.onsubmit=e=>{
  e.preventDefault();if(!panel.isConnected||state.view!=="local"||!connectorImportEnabled())return;
  try{const batch=selectedTextCollection(label.value,body.value);graph.ingestLocal(batch);localSets.set(batch.collection,batch);body.value="";label.value="";renderLocal();$("status").textContent="Private text capture added. Index or preview it explicitly."}
  catch(err){status.textContent=err.message}
 };
 panel.append(form);parent.append(panel);
}
function renderLocal(){
 const s=sheet("Local files","Explore explicitly selected files and folders as private session nodes.");
 s.append(note("Files and relative directory names remain in this browser session by default. Explicit local AI analysis sends selected content only to your configured local daemon. Private resources are not included in saved research exports. Reloading clears file access. Empty folders are not exposed by the browser directory picker."));
 for(const directory of [false,true]){
  const input=el("input");input.type="file";input.multiple=true;input.hidden=true;if(directory)input.setAttribute("webkitdirectory","");
  input.setAttribute("aria-label",directory?"Select local directory":"Select local files");
  input.onchange=()=>{try{const batch=localCollection(input.files,{directory});graph.ingestLocal(batch);localSets.set(batch.collection,batch);renderLocal();$("status").textContent=batch.nodes.length+" private resource nodes added."}catch(e){$("status").textContent=e.message}finally{input.value=""}};
  s.append(button(directory?"Choose folder":"Choose files",()=>input.click()),input);
 }
 appendSelectedTextCapture(s);
 const connector=el("div");connector.append(heading("Private account metadata"),note("Import explicitly exported Gmail or Drive metadata, or pair with a locally authorized companion to refresh metadata. OAuth credentials remain outside the browser. Use a loopback-hosted Nexus instance; do not upload private snapshots to public hosting."));
 if(connectorImportEnabled()){const input=el("input");input.type="file";input.accept=".json,application/json";input.hidden=true;input.setAttribute("aria-label","Import private metadata snapshot");
 input.onchange=async()=>{const file=input.files?.[0];input.value="";if(!file)return;const original=state;try{const batch=await readSnapshot(file);if(state!==original)return;graph.ingestLocal(batch);localSets.set(batch.collection,batch);renderLocal();$("status").textContent="Private metadata imported: "+batch.nodes.length+" nodes."}catch(e){if(state===original)$("status").textContent=e.message}};
 connector.append(button("Import private metadata",()=>input.click()),input)}
 renderLiveAccount(connector);s.append(connector);
 const remembered=el("div");remembered.append(heading("Remembered file references"));s.append(remembered);renderRemembered(remembered);
 s.append(el("p","Session resource limit: "+[...graph.nodes.values()].filter(n=>n.local).length+" / "+LOCAL_LIMIT,"muted"));
 for(const b of localSets.values()){
  const root=graph.nodes.get(b.root),card=el("div",null,"card");
  card.append(nodeRow(root,()=>openDetail(root.id)),el("small",(b.live?"Refreshed account metadata":b.connector?"Imported account metadata":b.handles.size+" files")+" · "+[...graph.nodes.values()].filter(n=>n.collectionId===b.collection).length+" resource nodes"),button("Explore collection",()=>{change({...defaults(),view:"graph",focus:root.id,selected:root.id,visible:[root.id],expanded:[root.id],collection:"local"});drillResource(root)}),button("Remove collection",()=>{removeCollection(b.collection);change({...defaults(),view:"local"})}));
  if(ollamaEnabled())card.append(button("Investigate this collection locally",()=>{clearPrivateRun();privateRun={collection:b.collection,goal:"",tag:"",controller:null,trace:[],result:null};renderLocal()}));
  s.append(card)
 }
 renderPrivateRun(s);
 if(!localSets.size)s.append(note("Select files or a directory to start. Local media, PDF, image, text and dataset previews are available for supported formats."));
}
let semantic=null,semanticUI={tag:"",query:"",results:[],controller:null,message:""};
function appendFindingContinuation(parent,f){
 const available=f.sources.filter(ref=>publicNode(graph.nodes.get(ref.id))&&can(graph.nodes.get(ref.id),"investigate"));
 const follow=el("select");follow.setAttribute("aria-label","Follow-up source");
 for(const ref of available){const option=el("option",ref.label||ref.id);option.value=ref.id;follow.append(option)}
 const resume=button("Continue finding",()=>startFindingInvestigation(f.id,follow.value,state.view==="graph"));
 resume.disabled=!!investigation.controller||!available.length;follow.disabled=resume.disabled;
 parent.append(follow,resume);if(!available.length)parent.append(note("Retrieve a public reference before continuing."));
}
function projectRetainedFinding(id){
 const f=local.findings.find(v=>v.id===id);if(!f)return;
 const ids=f.sources.map(s=>s.id).filter(id=>publicNode(graph.nodes.get(id)));
 if(!ids.length){$("status").textContent="No cited public resources loaded. Retrieve a reference before exploring.";return}
 openFindingSnapshot({kind:"finding",ids,goal:f.goal,finding:f.finding,model:f.model,status:"Retained · unreviewed",sources:structuredClone(f.sources),inspections:[],retainedId:f.id});
}
function projectFinding(result){
 if(!findingSourcesCurrent(graph,result)){$("status").textContent="Finding sources changed or are unavailable. Reinspect before projecting.";return}
 const retained=local.findings.find(f=>f.id===investigation.saved);
 openFindingSnapshot({kind:"finding",ids:[...result.citations],goal:result.goal,finding:result.finding,model:result.model,status:result.status,sources:structuredClone(result.sources),inspections:inspectedSnapshots(result),retainedId:retained?.id||null});
}
function openFindingSnapshot(snapshot){
 const ids=snapshot.ids,id=retainOperation(snapshot);
 graphOperation="finding";
 change({...defaults(),resultCollection:id,view:"graph",visible:ids,selected:ids[0],focus:null,hidden:local.pins.filter(id=>!ids.includes(id)),historical:true,spotlight:false});
 $("graph-discovery-operation")?.querySelector("button")?.focus({preventScroll:true});
}
function appendFindingProjection(parent,snapshot){
 parent.append(el("h3",snapshot.goal),el("p",snapshot.finding),el("small",snapshot.model+" · "+snapshot.status),note("Citations are inspected resource references, not proof. Indexed-source checks do not refresh remote providers."));
 for(const ref of snapshot.sources){
  const n=graph.nodes.get(ref.id),projection=snapshot.inspections.find(v=>v.id===ref.id),current=inspectionCurrent(graph,projection),card=el("div",null,"card");
  card.append(el("h3",ref.label||ref.id),el("small",[ref.revision,ref.locator].filter(Boolean).join(" · ")),el("p",projection?(current?"Matches inspected indexed projection":"Changed or unavailable in current index"):publicNode(n)?"Loaded reference · historical inspection not revalidated":"Reference unavailable in current index","muted"));
  if(publicNode(n))card.append(button("Inspect cited resource",()=>openPreviewDetails(ref.id)));
  parent.append(card)
 }
 const retained=local.findings.find(f=>f.id===snapshot.retainedId);
 if(retained)appendFindingContinuation(parent,retained);
 else if(snapshot.retainedId)parent.append(note("Retained finding no longer available."));
 else parent.append(note("Retain this finding in Investigations to start a linked follow-up."));
}
function exploreInvestigationNodes(ids){
 const visible=[...new Set(ids)].filter(id=>publicNode(graph.nodes.get(id))).slice(0,LIMIT);
 if(!visible.length){$("status").textContent="No referenced public resources are currently loaded.";return}
 change({...defaults(),view:"graph",visible,selected:visible[0],focus:visible[0],expanded:[],hidden:local.pins.filter(id=>!visible.includes(id)),historical:true,spotlight:false});
}
function renderSemantic(parent){
 const block=el("details");block.open=true;block.append(el("summary","Semantic discovery"));
 if(!ollamaEnabled()){block.append(note("Semantic embeddings require a trusted loopback Nexus instance with a local Ollama embedding model. Ordinary search remains available on this site."));parent.append(block);return}
 if(!semantic)semantic=createSemanticIndex(graph);
 const tag=el("input"),query=el("input"),status=el("p","","muted");
 tag.value=semanticUI.tag;tag.placeholder="Installed embedding model tag";tag.setAttribute("aria-label","Embedding model tag");tag.disabled=!!semanticUI.controller;tag.oninput=()=>{semanticUI.tag=tag.value;semanticUI.results=[];for(const row of block.querySelectorAll(".semantic-candidate"))row.remove()};
 query.value=semanticUI.query;query.placeholder="Public meaning-based query";query.maxLength=500;query.setAttribute("aria-label","Semantic query");query.disabled=!!semanticUI.controller;query.oninput=()=>semanticUI.query=query.value;
 const report=()=>{const v=semantic.status();status.textContent=v.indexed+" / "+v.eligible+" public resources indexed"+(v.total>v.eligible?" (first "+v.cap+" of "+v.total+" eligible)":"")+" · session only. "+semanticUI.message};
 const run=async kind=>{
  if(semanticUI.controller)return;
  try{
   const model=localEmbeddingModel(semanticUI.tag);
   if(!confirm(kind==="index"?"Send bounded public graph descriptions to the local embedding model? No private resources are included.":"Send this public query to the local embedding model?"))return;
   const controller=new AbortController();semanticUI.controller=controller;semanticUI.results=[];semanticUI.message="Working…";renderInvestigation();
   const timeout=setTimeout(()=>controller.abort(),120000);
   try{if(kind==="index"){const v=await semantic.update(model,{signal:controller.signal,onProgress:()=>{if(state.view==="investigate"){semanticUI.message="Indexing…";renderInvestigation()}}});semanticUI.message=v.added+" new or changed vectors."}
   else{semanticUI.results=await semantic.search(model,semanticUI.query,{signal:controller.signal});semanticUI.message="Similarity candidates, not evidence."}}
   finally{clearTimeout(timeout)}
  }catch(e){semanticUI.message=semanticUI.controller?.signal.aborted?"Cancelled or timed out":e.message}
  finally{semanticUI.controller=null;if(state.view==="investigate")renderInvestigation()}
 };
 const build=button("Update semantic index",()=>run("index")),search=button("Semantic search",()=>run("search")),cancel=button("Cancel semantic operation",()=>semanticUI.controller?.abort()),clear=button("Clear semantic index",()=>{semantic.clear();semanticUI.results=[];semanticUI.message="Index cleared.";renderInvestigation()});
 build.disabled=search.disabled=clear.disabled=!!semanticUI.controller;cancel.disabled=!semanticUI.controller;
 block.append(note("Optional local embeddings over public descriptions only. Up to 64 new or changed resources per update, 512 total. Similarity is a retrieval signal, not truth or support."),tag,build,clear,query,search,cancel,status);report();
 for(const hit of semanticUI.results){const n=graph.nodes.get(hit.id);if(publicNode(n)){const card=el("div",null,"card semantic-candidate");card.append(nodeRow(n,()=>openDetail(n.id)),el("small","Cosine similarity "+hit.similarity.toFixed(3)));block.append(card)}}
 if(semanticUI.results.length)block.append(button("Explore semantic candidates",()=>exploreInvestigationNodes(semanticUI.results.map(x=>x.id)),"semantic-candidate"));
 parent.append(block)
}
let investigation={error:"",parentId:null,contextId:null,contextIds:[],goal:"",model:"deterministic",tag:"",mode:"researcher",providers:[],controller:null,trace:[],result:null,saved:false,accepted:new Set()};
function startContextInvestigation(id,inline=false){
 const ids=Array.isArray(id)?[...id]:[id];if(investigation.controller||!eligibleInvestigationSelection(ids))return;
 investigation.parentId=null;investigation.contextId=ids[0];investigation.contextIds=ids;investigation.goal="";investigation.trace=[];investigation.result=null;investigation.saved=false;investigation.accepted=new Set();investigation.error="";
 if(inline&&state.view==="graph"){cancelDiscovery(false);graphOperation="investigate";renderGraph();$("graph-investigation-controls")?.querySelector("textarea")?.focus({preventScroll:true})}
 else change({view:"investigate"});
}
function eligibleInvestigationSelection(ids){return publicInvestigationSelection(graph,ids)}
function startFindingInvestigation(parentId,id,inline=false){
 const parent=local.findings.find(f=>f.id===parentId),n=graph.nodes.get(id);
 if(investigation.controller||!parent?.sources.some(ref=>ref.id===id)||!publicNode(n)||!can(n,"investigate"))return;
 investigation.parentId=parentId;investigation.contextId=id;investigation.contextIds=[id];investigation.error="";investigation.goal="";investigation.trace=[];investigation.result=null;investigation.saved=false;investigation.accepted=new Set();
 if(inline&&state.view==="graph"){cancelDiscovery(false);graphOperation="investigate";renderGraph();$("graph-investigation-controls")?.querySelector("textarea")?.focus({preventScroll:true})}else change({view:"investigate"});
}
function investigationVisible(){return state.view==="investigate"||(state.view==="graph"&&graphOperation==="investigate"&&!!$("graph-investigation-controls")?.isConnected)}
function currentInvestigationIds(){return investigation.contextIds.length?investigation.contextIds:investigation.contextId===null?[]:[investigation.contextId]}
function contextPreparationBusy(){return currentInvestigationIds().some(id=>externalBusy.has(id))}
function renderInvestigation(){
 if(!investigationVisible())return;
 const inline=state.view==="graph",s=inline?$("graph-investigation-controls"):sheet("Investigations","Bounded, traceable public knowledge exploration. No private files, account data, notes or proposals are available to the runner.");
 if(inline)s.replaceChildren();
 s.append(note("Deterministic mode uses existing search and graph operations, not AI. Local Ollama is optional and receives only the explicitly entered question and public results. Hosted Groq/OpenRouter requires the optional loopback companion and operator-configured credentials. Hosted requests transmit the public question and inspected public data; provider charges and retention rules may apply."));
 const goal=el("textarea");goal.maxLength=500;goal.value=investigation.goal;goal.placeholder="Public topic or question (e.g. URRT)";goal.setAttribute("aria-label","Investigation question");goal.disabled=!!investigation.controller;goal.oninput=()=>investigation.goal=goal.value;
 const mode=el("select");mode.setAttribute("aria-label","Investigation model");for(const [v,label] of [["deterministic","Deterministic exploration"],...(ollamaEnabled()?[["ollama","Local Ollama (experimental)"],...Object.entries(HOSTED_MODELS).map(([id,label])=>[id,"Hosted "+label+" (local companion)"])]:[])]){const opt=el("option",label);opt.value=v;mode.append(opt)}mode.value=investigation.model;mode.disabled=!!investigation.controller;mode.onchange=()=>{investigation.model=mode.value;renderInvestigation()};
 if(investigation.parentId){const parent=local.findings.find(f=>f.id===investigation.parentId),block=el("div",null,"card");block.append(heading("Continuing a retained finding"),el("p",parent?.goal||"Parent finding unavailable"),el("p",parent?.finding||""),note("The earlier finding stays in this browser. Only your new question and selected public resource are used by the model. Reinspect the source before retaining a follow-up."));s.append(block)}
 if(investigation.contextId!==null){const ids=investigation.contextIds.length?investigation.contextIds:[investigation.contextId],block=el("div",null,"card");block.append(heading(ids.length>1?"Selected investigation resources":"Selected investigation resource"));for(const id of ids){const n=graph.nodes.get(id);block.append(el("p",publicNode(n)?n.label:"Resource unavailable"),el("small",id))}const clear=button("Clear resource context",()=>{investigation.parentId=null;investigation.contextId=null;investigation.contextIds=[];investigation.trace=[];investigation.result=null;renderInvestigation()});clear.disabled=!!investigation.controller;block.append(clear);s.append(block)}
 if(investigation.contextId!==null&&!investigation.controller&&!investigation.result&&!investigation.trace.length){
  const ids=currentInvestigationIds(),ideas=contextualInvestigationIdeas(graph,ids);
  if(ideas.length){
   const group=el("section",null,"card");group.setAttribute("aria-label","Suggested investigation questions");
   group.append(heading("Suggested questions"),el("small","Based on the current public resource context. Choose a question to edit; nothing runs until you start. Deterministic mode explores indexed relationships rather than answering analytical questions."));
   for(const idea of ideas){
    const row=el("div",null,"actions"),pick=button(idea.label,()=>{if(investigation.controller||!eligibleInvestigationSelection(ids))return;if(investigation.goal.trim()&&investigation.goal!==idea.question&&!confirm("Replace your current investigation question?"))return;investigation.goal=idea.question;goal.value=idea.question;goal.focus()});
    row.append(pick,el("small",idea.reason));group.append(row);
   }
   s.append(group)
  }
  const preparation=contextualPreparation(graph,ids);
  if(preparation.length){
   const group=el("section",null,"card");group.setAttribute("aria-label","Investigation source preparation");
   group.append(heading("Source preparation"),el("small","Optional public retrieval for selected resources. Each action contacts its named provider; nothing is retrieved automatically."));
   for(const step of preparation){
    const row=el("div",null,"card");row.append(el("h3",step.label),el("p",step.reason));
    if(step.action==="retrieve"){const b=button(externalBusy.has(step.id)?"Retrieving selected source…":"Retrieve selected source",()=>retrieve(step.id,{preparation:true}));b.disabled=contextPreparationBusy();row.append(b)}
    group.append(row)
   }
   s.append(group)
  }
 }
 s.append(goal,mode);
 if(investigation.model!=="deterministic"){const preset=el("select");preset.setAttribute("aria-label","Investigation operating mode");for(const [id,p] of Object.entries(MODES)){const opt=el("option",p.label+" · "+p.steps+" steps");opt.value=id;preset.append(opt)}preset.value=investigation.mode;preset.disabled=!!investigation.controller;preset.onchange=()=>{investigation.mode=preset.value;renderInvestigation()};s.append(preset,note(MODES[investigation.mode].instruction));const tag=el("input");tag.value=investigation.tag;tag.placeholder=investigation.model==="ollama"?"Installed local model tag":"Operator-configured hosted model ID";tag.setAttribute("aria-label",investigation.model==="ollama"?"Ollama model tag":"Hosted model ID");tag.disabled=!!investigation.controller;tag.oninput=()=>investigation.tag=tag.value;s.append(tag);
  const permissions=el("details");permissions.append(el("summary","Optional public provider retrieval"),note("Selected providers may receive public search terms or exact indexed resource identifiers, according to supported operations. Maximum four provider operations per session. No private resources are available."));
  for(const [id,p] of Object.entries(PROVIDERS)){const supported=providerOperations(id);if(!supported.length)continue;const label=el("label",null,"check"),input=el("input");input.type="checkbox";input.checked=investigation.providers.includes(id);input.disabled=!!investigation.controller;input.onchange=()=>{investigation.providers=input.checked?[...new Set([...investigation.providers,id])]:investigation.providers.filter(v=>v!==id)};label.append(input,document.createTextNode(p.label+(supported.includes("search")?" · search and retrieve":" · retrieve indexed resources only")));permissions.append(label)}
  if(MODES[investigation.mode].discovery)s.append(permissions)}
 const status=el("p",investigation.controller?"Investigation running…":investigation.error||investigation.result?.status||"Ready","muted"),start=button("Start investigation",async()=>{
  if(investigation.controller||contextPreparationBusy())return;
  try{
   if(!investigation.goal.trim())throw Error("Enter a public research question");
   const parentId=investigation.parentId,contextId=investigation.contextId,contextIds=[...investigation.contextIds];
   if(contextId!==null&&!eligibleInvestigationSelection(contextIds.length?contextIds:[contextId]))throw Error("Selected public investigation resources unavailable");
   if(parentId&&!local.findings.find(f=>f.id===parentId)?.sources.some(ref=>ref.id===contextId))throw Error("Parent finding or selected source unavailable");
   const isAI=investigation.model!=="deterministic",preset=isAI?investigation.mode:"researcher";
   const model=investigation.model==="ollama"?ollamaModel(investigation.tag):isAI?hostedModel(investigation.model,investigation.tag):deterministicModel();
   const providers=isAI&&MODES[preset].discovery?investigation.providers.slice():[];
   if(isAI&&!confirm((investigation.model==="ollama"?"Send public question and results to local Ollama?":"Send public question and results to "+HOSTED_MODELS[investigation.model]+" via the local companion? Provider charges and retention rules may apply.")+" "+(providers.length?"Approved public provider operations may contact: "+providers.map(id=>PROVIDERS[id].label).join(", ")+". ":"")+(contextId?"Selected public resource IDs will also be shared ("+(contextIds.length||1)+"). ":"")+"Do not include private information."))return;
   const controller=new AbortController();investigation.controller=controller;investigation.error="";investigation.trace=[];investigation.result=null;investigation.saved=false;investigation.accepted=new Set();renderInvestigation();
   investigation.result=await investigate({graph,model,goal:investigation.goal,...(contextIds.length>1?{contextIds}:{contextId}),providers,mode:preset,signal:controller.signal,onEvent:e=>{investigation.trace.push(e);if(investigationVisible())renderInvestigation()}});
   if(parentId){investigation.result.parentId=parentId;investigation.result.continuationSource=contextId}
   investigation.controller=null;if(investigationVisible())renderInvestigation();
  }catch(e){investigation.controller=null;investigation.error=e.message;if(investigationVisible())renderInvestigation()}
 },"primary");start.disabled=!!investigation.controller||contextPreparationBusy();
 const cancel=button("Cancel investigation",()=>investigation.controller?.abort());cancel.disabled=!investigation.controller;s.append(start,cancel,status,heading("Activity trail"));
 const trailIds=investigation.trace.flatMap(e=>[e.result.node?.id,e.result.left?.id,e.result.right?.id,...(e.result.items||[]).map(v=>v.node?.id||v.id)]).filter(Boolean);
 if(trailIds.length)s.append(button("Explore investigation graph",()=>exploreInvestigationNodes(trailIds)));
 for(const e of investigation.trace){const card=el("div",null,"card");card.append(el("h3",e.step+" · "+e.name),el("small",JSON.stringify(e.args)));
 const ids=[e.result.node?.id,e.result.left?.id,e.result.right?.id,...(e.result.items||[]).map(v=>v.node?.id||v.id)].filter(Boolean);
 for(const id of [...new Set(ids)].slice(0,20)){const n=graph.nodes.get(id);if(publicNode(n))card.append(nodeRow(n,()=>openDetail(id)))}
 const details=el("details");details.append(el("summary","Structured result"),el("pre",JSON.stringify(e.result,null,2),"text-preview"));card.append(details);s.append(card)}
 const result=investigation.result;
 if(result?.actions?.length){s.append(heading("Suggested navigation"),note("These suggestions are not executed automatically. Review the operation and reason before navigating."));
  for(const a of result.actions){const card=el("div",null,"card");
   card.append(el("h3",a.target.label),el("small",a.id),el("p",a.reason),el("small",[a.target.revision,a.target.source?.locator||a.target.source?.url||a.target.url].filter(Boolean).join(" · ")));
   const approve=button(NAVIGATION[a.kind]||"Unavailable operation",()=>{if(!navigationAvailable(graph,a)){approve.disabled=true;card.append(note("Resource changed or is no longer available. Run a new investigation."));return}navigateResource(a.kind,a.id)});
   approve.disabled=!navigationAvailable(graph,a);if(approve.disabled)card.append(note("Resource changed or is no longer available."));
   card.append(approve);s.append(card)
  }
 }
 if(result?.proposals?.length){s.append(heading("Relationship drafts"),note("These are model-generated candidates, not verified evidence. Review each reason and its cited resources before accepting."));
  for(const [i,p] of result.proposals.entries()){const card=el("div",null,"card"),a=graph.nodes.get(p.from),b=graph.nodes.get(p.to);
   card.append(el("h3",(a?.label||p.from)+" → "+(b?.label||p.to)),el("small",p.predicate+" · "+result.model),el("p",p.reason));
   for(const e of p.evidence){const n=graph.nodes.get(e.id);if(publicNode(n))card.append(nodeRow(n,()=>openDetail(e.id)),el("small",[e.revision,e.locator].filter(Boolean).join(" · ")))}
   const accept=button(investigation.accepted.has(i)?"Accepted private proposal":"Accept relationship draft",()=>{
    if(investigation.accepted.has(i))return;
    if(!relationshipDraftCurrent(graph,p)){accept.disabled=true;card.append(note("Draft source projections changed or are unavailable. Reinspect before accepting."));return}
    try{local=putRelation(local,{...p,id:"proposal-"+crypto.randomUUID(),created:new Date().toISOString(),attribution:"AI proposal · "+result.model+" · user accepted"});graph.setPrivateRelations(local.relations);investigation.accepted.add(i);const ok=saveLocal();renderInvestigation();$("status").textContent=ok?"Draft accepted as an unreviewed private proposal":"Proposal in memory; storage unavailable"}catch(e){status.textContent=e.message}
   });accept.disabled=investigation.accepted.has(i)||!relationshipDraftCurrent(graph,p);if(!relationshipDraftCurrent(graph,p))card.append(note("Draft source projections changed or are unavailable."));card.append(accept);s.append(card)
  }
 }
 if(result?.finding){const canRetainFollowup=!result.parentId||(local.findings.some(f=>f.id===result.parentId&&f.sources.some(ref=>ref.id===result.continuationSource))&&result.citations.includes(result.continuationSource));if(!canRetainFollowup)s.append(note("A follow-up must cite its freshly inspected selected source and retain an available parent."));s.append(heading("Unreviewed finding"),el("p",result.finding),el("small",result.model+" · "+result.status));
 for(const id of result.citations){const n=graph.nodes.get(id);if(publicNode(n))s.append(nodeRow(n,()=>openDetail(id)))}
 const sourcesCurrent=findingSourcesCurrent(graph,result);
 if(result.citations.length&&!sourcesCurrent)s.append(note("One or more inspected source projections changed or are unavailable. Reinspect before retaining this finding."));
 const project=button("Explore finding and sources",()=>projectFinding(result));project.disabled=!sourcesCurrent;s.append(project);
 const retained=local.findings.find(f=>f.id===investigation.saved);
 const save=button(retained?"Finding retained":"Accept finding into workspace",()=>{
  if(local.findings.some(f=>f.id===investigation.saved)||!canRetainFollowup)return;
  if(!findingSourcesCurrent(graph,result)){renderInvestigation();return}
  try{const id="finding-"+crypto.randomUUID();local=addFinding(local,{id,goal:result.goal,finding:result.finding,model:result.model,mode:result.mode,created:new Date().toISOString(),sources:result.sources,parentId:result.parentId});investigation.saved=id;const ok=saveLocal();renderInvestigation();$("status").textContent=ok?"Finding retained in research workspace":"Finding in memory; storage unavailable"}catch(e){status.textContent=e.message}
 });save.disabled=!!retained||!canRetainFollowup||!sourcesCurrent;s.append(save);if(retained)appendFindingContinuation(s,retained);if(!result.citations.length)s.append(note("No inspected sources; this result cannot be accepted as a sourced finding."))}
 if(!inline)renderSemantic(s);
}
function render(){
 if(discovery.busy&&state.view!=="discover"&&!(state.view==="graph"&&graphOperation==="search"))cancelDiscovery(false);
 if(state.view!=="local")clearPrivateRun();
 releasePreviews();closeMenu();renderEpoch++;renderChrome();renderDetails();$("status").textContent=graph.nodes.size+" indexed nodes · "+graph.edges.size+" relationships · "+data.current.length+" current works";
 if(state.view==="investigate")renderInvestigation();else if(state.view==="local")renderLocal();else if(state.view==="discover")renderDiscovery();else if(state.view==="detail")renderDetail();else if(state.view==="list")renderList();else if(state.view==="compare")renderCompare();else if(state.view==="notes")renderNotes();else if(state.view==="submit")renderSubmit();else if(state.view==="policy")renderPolicy();else renderGraph()
}
function setup(){
 document.addEventListener("pointerdown",e=>{if(menu&&!menu.contains(e.target))closeMenu()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu){closeMenu();return}if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.("input,textarea,select,button,[contenteditable=true]")||state.view!=="graph")return;if(e.key==="Escape")clearPreview();if(e.key.toLowerCase()==="f")$("fit-graph")?.click()});
 const mobile=matchMedia("(max-width:760px)").matches;if(mobile)$("app").classList.add("no-explorer","no-inspector");
 const toggle=k=>$("app").classList.toggle("no-"+k);
 for(const k of ["explorer","inspector"]){$("hide-"+k).onclick=()=>toggle(k);$("show-"+k).onclick=()=>toggle(k)}
 $("back").onclick=()=>history.back();$("forward").onclick=()=>history.forward();$("submit").onclick=()=>change({view:"submit"});
 $("search-form").onsubmit=e=>{e.preventDefault();state.query=$("search").value;doSearch()};
 $("search").oninput=e=>{lastNodeClick=null;state.query=e.target.value;state.preview=null;state.trail=[];state.spotlight=false;store(true);renderResults();if(state.view==="graph")renderGraph();else if(state.view==="list")renderList()};
 window.addEventListener("popstate",e=>{lastNodeClick=null;if(e.state?.nexus){state=historyView(e.state)?restore(historyView(e.state)):fromHash();step=e.state.step||0;maxStep=Math.max(step,maxStep);lastHash=location.hash;render()}else{state=fromHash();step=0;maxStep=0;store(true);render()}});
 window.addEventListener("hashchange",()=>{if(location.hash===lastHash)return;state=fromHash();step=0;maxStep=0;store(true);render()});
 if(history.state?.nexus){const old=historyView(history.state);if((old?.view==="graph"||old?.view==="detail")&&hasLocalState(old)){state=initial();state.view="local";step=0;maxStep=0}else{const missing=(old?.view==="detail"?[old.tab]:old?.view==="graph"?[old.focus,old.selected]:[]).find(id=>parseExternal(id)&&!graph.nodes.has(id));if(missing){state=initial();state.view="discover";discovery.recover=missing}else state=old?restore(old):fromHash();step=history.state.step||0;maxStep=step}}else state=fromHash();
 store(true);render()
}
fetch("catalog.json").then(r=>{if(!r.ok)throw Error("Catalog request failed");return r.json()}).then(d=>{data=d;graph=makeGraph(data);graph.setPrivateRelations(local.relations);setup()}).catch(e=>{console.error(e);$("content").replaceChildren(note("Knowledge catalog unavailable. Reload to try again."),anchor("Submit an idea by email","mailto:superior.mi.labs@gmail.com?subject=%5BBackyard%20Theorists%5D%20Submission"));$("submit").onclick=()=>location.href="mailto:superior.mi.labs@gmail.com?subject=%5BBackyard%20Theorists%5D%20Submission"});
