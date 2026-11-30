// Public read-only command boundary. Never return graph objects or private workspace state.
import {isLocalId} from "./resources.mjs";
import {resourceCapabilities} from "./capabilities.mjs";
import {PROVIDERS,parseExternal,searchProvider,expandProvider,providerSource} from "./providers.mjs";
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
// Inspect only already retrieved, versioned public excerpts. Never fetch or execute content here.
function retrievedExcerpt(n){
 const parsed=parseExternal(n.id);
 if(!publicNode(n)||!n.external||n.provider!=="github"||parsed?.provider!=="github"||!parsed.key.startsWith("file/")||n.resourceKind!=="file"||typeof n.previewText!=="string"||!n.previewText.length||parsed.key.split("/")[3]!==n.revision)return {};
 const text=clip(n.previewText,2048);
 return {excerpt:{text,locator:providerSource(n),revision:n.revision,kind:"retrieved-text",partial:n.previewPartial!==false||text.length<n.previewText.length}};
}
function inspect(n){
 const source=typeof n.source==="string"?{locator:clip(n.source)}:n.type==="source"?{url:clip(n.source?.url,1000),credit:clip(n.source?.credit),edition:clip(n.source?.edition)}:{};
 return {...summary(n),capabilities:[...resourceCapabilities(n)],description:clip(n.description,1400),source,...retrievedExcerpt(n),...(n.record?{publication:{id:n.record.id,version:clip(n.record.version),title:clip(n.record.title),published:clip(n.record.published)}}:{}),...(n.type==="material"?{asset:{url:clip(n.url,1000),format:clip(n.format),rights:clip(n.description)}}:{}),...(n.external?{provider:n.provider,url:clip(n.url,1000),retrieved:clip(n.retrieved),scope:clip(n.scope),license:clip(n.license)}:{}),...(n.assessment?{assessment:Object.fromEntries(["evidence_kind","assessment","scope","uncertainty","attribution","review"].map(k=>[k,clip(n.assessment[k])]))}:{})};
}
const edgeView=e=>({from:e.from,to:e.to,type:e.type,origin:e.origin,predicate:clip(e.predicate,180),source:clip(e.source),status:clip(e.status),attribution:clip(e.attribution)});
// Capture exact node objects, not a mutable collection wildcard. Revocation/removal invalidates access.
export function privateScope(graph,collection){
 const entries=new Map([...graph.nodes.values()].filter(n=>n.local&&isLocalId(n.id)&&n.collectionId===collection).map(n=>[n.id,n]));
 if(!entries.size)throw Error("Select an available private collection");
 return Object.freeze({size:entries.size,allows:n=>!!n&&entries.get(n.id)===n&&graph.nodes.get(n.id)===n});
}
export function createCommands(graph,{scope=null}={}){
 const permits=scope?scope.allows:publicNode,edgeAllowed=scope?e=>e.origin==="local"&&["local-contains","local-shared"].includes(e.type):publicEdge;
 const project=n=>scope?{...summary(n),capabilities:[...resourceCapabilities(n)],description:clip(n.description,1400),source:{locator:clip(n.source||n.description,1000)},retrieved:clip(n.retrieved),...(n.type==="local-section"?{text:clip(n.text,4096)}:{})}:inspect(n);
 function node(id){const n=graph.nodes.get(id);if(!permits(n))throw Error("Resource unavailable in "+(scope?"selected private":"public")+" investigation scope");return n}
 function connections(id){node(id);const all=graph.neighbors(id,{historical:true}).filter(v=>permits(v.node)&&edgeAllowed(v.edge));return {items:all.slice(0,20).map(v=>({node:summary(v.node),edge:edgeView(v.edge)})),partial:all.length>20}}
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

// Optional session-bound public discovery. No unrestricted URL tool or private query source.
export function discoveryTools(providers=[]){
 const allowed=[...new Set(providers)].filter(p=>Object.hasOwn(PROVIDERS,p)&&PROVIDERS[p].searchable!==false);
 if(!allowed.length)return [];
 return [
 {type:"function",function:{name:"nexus_discover",description:"Search an explicitly enabled public provider. Query is sent to that provider.",parameters:{type:"object",properties:{provider:{type:"string",enum:allowed},query:{type:"string"}},required:["provider","query"],additionalProperties:false}}},
 {type:"function",function:{name:"nexus_retrieve",description:"Retrieve public relationships for an already indexed external node from an enabled provider.",parameters:{type:"object",properties:{id:{type:"string"}},required:["id"],additionalProperties:false}}}
 ];
}
export function createDiscoveryCommands(graph,{providers=[],signal,search=searchProvider,expand=expandProvider}={}){
 const allowed=new Set(discoveryTools(providers)[0]?.function.parameters.properties.provider.enum||[]);
 let remaining=4;
 const assertActive=()=>{if(signal?.aborted)throw Error("Investigation cancelled")};
 function spend(){assertActive();if(!remaining)throw Error("External retrieval budget reached");remaining--}
 async function execute(name,args){
  if(!args||typeof args!=="object"||Array.isArray(args))throw Error("Invalid discovery arguments");
  if(name==="nexus_discover"){
   if(Object.keys(args).sort().join(",")!=="provider,query"||!allowed.has(args.provider)||typeof args.query!=="string"||!args.query.trim()||args.query.length>120||/[\x00-\x1f]/.test(args.query))throw Error("Public provider or query not authorized");
   spend();let hits;try{hits=await search(args.provider,args.query)}catch{assertActive();return {provider:args.provider,items:[],remaining,error:"Provider unavailable"}}assertActive();
   const nodes=hits.filter(n=>publicNode(n)&&parseExternal(n.id)?.provider===args.provider).slice(0,12);
   graph.ingest({nodes,edges:[]});
   return {provider:args.provider,items:nodes.map(summary),remaining};
  }
  if(name==="nexus_retrieve"){
   if(Object.keys(args).join(",")!=="id"||typeof args.id!=="string"||args.id.length>700||!publicNode(graph.nodes.get(args.id))||!allowed.has(parseExternal(args.id)?.provider))throw Error("Resource or provider not authorized");
   spend();let batch;try{batch=await expand(args.id)}catch{assertActive();return {id:args.id,items:[],remaining,error:"Provider unavailable"}}assertActive();
   if(batch.root!==args.id||!Array.isArray(batch.nodes)||!batch.nodes.some(n=>n.id===args.id)||batch.nodes.some(n=>!publicNode(n)||!parseExternal(n.id)))throw Error("Unexpected provider identity");
   graph.ingest(batch);
   return {id:args.id,...createCommands(graph).execute("nexus_connections",{id:args.id}),remaining,providerPartial:!!batch.truncated};
  }
  throw Error("Unknown discovery command");
 }
 return {execute};
}
