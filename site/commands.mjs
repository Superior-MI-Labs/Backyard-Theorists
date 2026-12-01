// Public read-only command boundary. Never return graph objects or private workspace state.
import {isLocalId} from "./resources.mjs";
import {resourceCapabilities} from "./capabilities.mjs";
import {PROVIDERS,parseExternal,searchProvider,expandProvider,retrievedExcerpt,providerSource,providerOperations} from "./providers.mjs";
const clip=(v,n=600)=>typeof v==="string"?v.slice(0,n):"";
export const publicNode=n=>!!n&&!n.local&&!isLocalId(n.id)&&n.visibility!=="session-private";
const publicEdge=e=>e&&["structural","explicit","external","discovered"].includes(e.origin);
const stringArg=(description,maxLength)=>({type:"string",description,minLength:1,maxLength});
const schemas={
 nexus_search:{description:"Search already indexed public resources; no network request.",properties:{query:stringArg("Public search terms",120)},required:["query"]},
 nexus_inspect:{description:"Inspect a public node with source locator and assessment.",properties:{id:stringArg("Exact node ID",700)},required:["id"]},
 nexus_connections:{description:"Read bounded public relationships; private overlays excluded.",properties:{id:stringArg("Exact node ID",700)},required:["id"]},
 nexus_compare:{description:"Read two public nodes and their direct public relationships; not an automated verdict.",properties:{left:stringArg("First exact node ID",700),right:stringArg("Second exact node ID",700)},required:["left","right"]}
};
export const COMMAND_VERSION="1.0";
export const commandTools=()=>Object.entries(schemas).map(([name,s])=>({type:"function",function:{name,description:s.description,parameters:{type:"object",properties:structuredClone(s.properties),required:[...s.required],additionalProperties:false}}}));
const summary=n=>({id:n.id,type:n.type,label:clip(n.label,180),revision:clip(n.version||String(n.revision||n.record?.version||(n.type==="source"?n.source?.edition:"")||""),160)});
// Only bounded inert metadata strings; never expose raw provider payloads or markup viewers.
function providerMetadata(n){
 const valid=(Array.isArray(n.properties)?n.properties:[]).filter(p=>typeof p?.property==="string"&&typeof p?.value==="string");
 return {items:valid.slice(0,12).map(p=>({property:clip(p.property,120),value:clip(p.value,300)})),partial:valid.length>12||valid.slice(0,12).some(p=>p.property.length>120||p.value.length>300)};
}
function inspect(n,graph){
 const source=typeof n.source==="string"?{locator:clip(n.source)}:n.type==="source"?{url:clip(n.source?.url,1000),credit:clip(n.source?.credit),edition:clip(n.source?.edition)}:n.external?{url:clip(providerSource(n),1000)}:{};
 return {...summary(n),capabilities:[...resourceCapabilities(n)],description:clip(n.description,1400),source,...(retrievedExcerpt(n)?{excerpt:retrievedExcerpt(n)}:{}),...(n.record?{publication:{id:n.record.id,version:clip(n.record.version),title:clip(n.record.title),published:clip(n.record.published)}}:{}),...(n.type==="material"?{asset:{url:clip(n.url,1000),format:clip(n.format),rights:clip(n.description)}}:{}),...(n.external?{provider:n.provider,url:clip(n.url,1000),retrieved:clip(n.retrieved),scope:clip(n.scope),license:clip(n.license),resourceKind:clip(n.resourceKind,80),coverage:graph.providerCoverage(n.id),providerMetadata:providerMetadata(n)}:{}),...(n.assessment?{assessment:Object.fromEntries(["evidence_kind","assessment","scope","uncertainty","attribution","review"].map(k=>[k,clip(n.assessment[k])]))}:{})};
}
const edgeView=e=>({from:e.from,to:e.to,type:e.type,origin:e.origin,predicate:clip(e.predicate,180),source:clip(e.source),status:clip(e.status),attribution:clip(e.attribution),...(e.origin==="external"&&e.referenceKind==="literal-mention"&&Number.isSafeInteger(e.referenceOffset)&&e.referenceOffset>=0?{reference:{kind:"literal-mention",offset:e.referenceOffset,revision:clip(e.revision,160)}}:{})});
// Capture exact node objects, not a mutable collection wildcard. Revocation/removal invalidates access.
export function privateScope(graph,collection){
 const entries=new Map([...graph.nodes.values()].filter(n=>n.local&&isLocalId(n.id)&&n.collectionId===collection).map(n=>[n.id,n]));
 if(!entries.size)throw Error("Select an available private collection");
 return Object.freeze({size:entries.size,allows:n=>!!n&&entries.get(n.id)===n&&graph.nodes.get(n.id)===n});
}
export function createCommands(graph,{scope=null}={}){
 const permits=scope?scope.allows:publicNode,edgeAllowed=scope?e=>e.origin==="local"&&["local-contains","local-shared"].includes(e.type):publicEdge;
 const project=n=>scope?{...summary(n),capabilities:[...resourceCapabilities(n)],description:clip(n.description,1400),source:{locator:clip(n.source||n.description,1000)},retrieved:clip(n.retrieved),...(n.type==="local-section"?{text:clip(n.text,4096)}:{})}:inspect(n,graph);
 function node(id){const n=graph.nodes.get(id);if(!permits(n))throw Error("Resource unavailable in "+(scope?"selected private":"public")+" investigation scope");return n}
 function connections(id){const n=node(id),all=graph.neighbors(id,{historical:true}).filter(v=>permits(v.node)&&edgeAllowed(v.edge));return {items:all.slice(0,20).map(v=>({node:summary(v.node),edge:edgeView(v.edge)})),partial:all.length>20,...(!scope&&n.external?{coverage:graph.providerCoverage(id)}:{})}}
 function execute(name,args){
  if(!Object.hasOwn(schemas,name)||!args||typeof args!=="object"||Array.isArray(args))throw Error("Unknown or invalid command");
  const {required,properties}=schemas[name];
  if(Object.keys(args).length!==required.length||required.some(k=>{const v=args[k],s=properties[k];return !Object.hasOwn(args,k)||typeof v!==s.type||!v.trim()||v.length<s.minLength||v.length>s.maxLength}))throw Error("Invalid command arguments");
  if(name==="nexus_search"){const all=graph.search({query:args.query,historical:true}).filter(permits);return {items:all.slice(0,16).map(summary),partial:all.length>16}}
  if(name==="nexus_inspect"){const n=node(args.id);return {node:project(n),citations:graph.neighbors(n.id,{historical:true}).filter(v=>permits(v.node)&&edgeAllowed(v.edge)&&v.edge.type==="citation").slice(0,20).map(v=>({node:project(v.node),edge:edgeView(v.edge)}))}}
  if(name==="nexus_connections")return connections(args.id);
  if(name==="nexus_compare"){const left=node(args.left),right=node(args.right);return {left:project(left),right:project(right),relationships:graph.induced([left.id,right.id]).filter(edgeAllowed).slice(0,12).map(edgeView)}}
 }
 return {execute};
}

// Shared typed public discovery operation. Search returns candidates, not graph mutations.
// Callers separately authorize providers, manage budgets and decide whether to ingest.
export function discoveryParameters(providers=[]){
 const allowed=[...new Set(providers)].filter(p=>providerOperations(p).includes("search"));
 return {type:"object",properties:{provider:{type:"string",enum:allowed},query:stringArg("Public search terms sent to selected provider",120)},required:["provider","query"],additionalProperties:false};
}
export function validateDiscovery(args,parameters){
 if(!args||typeof args!=="object"||Array.isArray(args)||Object.keys(args).sort().join(",")!=="provider,query"||!parameters.properties.provider.enum.includes(args.provider)||typeof args.query!=="string"||!args.query.trim()||args.query.length>parameters.properties.query.maxLength||/[\x00-\x1f]/.test(args.query))throw Error("Public provider or query not authorized");
 return {provider:args.provider,query:args.query.trim()};
}
export async function searchCandidates(args,{providers=[],signal,search=searchProvider}={}){
 const {provider,query}=validateDiscovery(args,discoveryParameters(providers));
 const active=()=>{if(signal?.aborted)throw Error("Discovery cancelled")};active();
 const hits=await search(provider,query);active();
 if(!Array.isArray(hits))throw Error("Invalid provider result");
 return hits.filter(n=>publicNode(n)&&n.external&&n.type==="external"&&parseExternal(n.id)?.provider===provider&&n.provider===provider&&parseExternal(n.id)?.key===n.key).slice(0,12);
}
export function discoveryCollection(results,{provider=null,limit=36}={}){
 const byId=new Map();
 for(const r of results||[]){
  if(r.error||(provider!==null&&r.provider!==provider)||!providerOperations(r.provider).includes("search"))continue;
  for(const n of r.nodes||[]){
   const p=parseExternal(n.id);
   if(!publicNode(n)||!n.external||n.type!=="external"||p?.provider!==r.provider||n.provider!==r.provider||p.key!==n.key)continue;
   if(!byId.has(n.id))byId.set(n.id,n);
   if(byId.size>=Math.max(1,Math.min(36,limit)))return [...byId.values()];
  }
 }
 return [...byId.values()];
}
// Optional session-bound public discovery. No unrestricted URL tool or private query source.
export function discoveryTools(providers=[]){
 const parameters=discoveryParameters(providers),allowed=parameters.properties.provider.enum;
 return [
 ...(allowed.length?[{type:"function",function:{name:"nexus_discover",description:"Search an explicitly enabled public provider. Query is sent to that provider.",parameters}}]:[]),
 ...(providers.some(p=>providerOperations(p).includes("retrieve"))?[{type:"function",function:{name:"nexus_retrieve",description:"Retrieve public relationships for an already indexed external node from an enabled provider.",parameters:{type:"object",properties:{id:stringArg("Exact indexed public external resource ID",700)},required:["id"],additionalProperties:false}}}]:[])
 ];
}
export function createDiscoveryCommands(graph,{providers=[],signal,search=searchProvider,expand=expandProvider}={}){
 const parameters=discoveryParameters(providers),allowed=new Set(providers.filter(p=>providerOperations(p).includes("retrieve")));
 let remaining=4;
 const assertActive=()=>{if(signal?.aborted)throw Error("Investigation cancelled")};
 function spend(){assertActive();if(!remaining)throw Error("External retrieval budget reached");remaining--}
 async function execute(name,args){
  if(!args||typeof args!=="object"||Array.isArray(args))throw Error("Invalid discovery arguments");
  if(name==="nexus_discover"){
   validateDiscovery(args,parameters);
   spend();let nodes;try{nodes=await searchCandidates(args,{providers:parameters.properties.provider.enum,signal,search})}catch{assertActive();return {provider:args.provider,items:[],remaining,error:"Provider unavailable"}}assertActive();
   graph.ingest({nodes,edges:[]});
   return {provider:args.provider,items:nodes.map(summary),remaining};
  }
  if(name==="nexus_retrieve"){
   if(Object.keys(args).join(",")!=="id"||typeof args.id!=="string"||args.id.length>700||!publicNode(graph.nodes.get(args.id))||!allowed.has(parseExternal(args.id)?.provider)||!resourceCapabilities(graph.nodes.get(args.id)).has("retrieve"))throw Error("Resource or provider not authorized");
   spend();let batch;try{batch=await expand(args.id)}catch{assertActive();return {id:args.id,items:[],remaining,error:"Provider unavailable"}}assertActive();
   if(batch.root!==args.id||!Array.isArray(batch.nodes)||!batch.nodes.some(n=>n.id===args.id)||batch.nodes.some(n=>!publicNode(n)||!parseExternal(n.id)))throw Error("Unexpected provider identity");
   graph.ingest(batch);
   return {id:args.id,...createCommands(graph).execute("nexus_connections",{id:args.id}),remaining,providerPartial:!!batch.truncated};
  }
  throw Error("Unknown discovery command");
 }
 return {execute};
}
