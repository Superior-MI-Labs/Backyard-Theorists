// Public read-only command boundary. Never return graph objects or private workspace state.
import {isLocalId} from "./resources.mjs";
const clip=(v,n=600)=>typeof v==="string"?v.slice(0,n):"";
export const publicNode=n=>!!n&&!n.local&&!isLocalId(n.id)&&n.visibility!=="session-private";
const publicEdge=e=>e&&["structural","explicit","external","discovered"].includes(e.origin);
const prop=(type,description)=>({type,description});
const schemas={
 nexus_search:{description:"Search already indexed public resources; no network request.",properties:{query:prop("string","Public search terms")},required:["query"]},
 nexus_inspect:{description:"Inspect a public node with source locator and assessment.",properties:{id:prop("string","Exact node ID")},required:["id"]},
 nexus_connections:{description:"Read bounded public relationships; private overlays excluded.",properties:{id:prop("string","Exact node ID")},required:["id"]},
 nexus_compare:{description:"Read two public nodes and their direct public relationships; not an automated verdict.",properties:{left:prop("string","First exact node ID"),right:prop("string","Second exact node ID")},required:["left","right"]}
};
export const COMMAND_VERSION="1.0";
export const commandTools=()=>Object.entries(schemas).map(([name,s])=>({type:"function",function:{name,description:s.description,parameters:{type:"object",properties:s.properties,required:s.required,additionalProperties:false}}}));
const summary=n=>({id:n.id,type:n.type,label:clip(n.label,180),revision:clip(n.version||String(n.revision||n.record?.version||""),160)});
function inspect(n){
 const source=typeof n.source==="string"?{locator:clip(n.source)}:n.type==="source"?{url:clip(n.source?.url,1000),credit:clip(n.source?.credit),edition:clip(n.source?.edition)}:{};
 return {...summary(n),description:clip(n.description,1400),source,...(n.record?{publication:{id:n.record.id,version:clip(n.record.version),title:clip(n.record.title),published:clip(n.record.published)}}:{}),...(n.type==="material"?{asset:{url:clip(n.url,1000),format:clip(n.format),rights:clip(n.description)}}:{}),...(n.external?{provider:n.provider,url:clip(n.url,1000),retrieved:clip(n.retrieved),scope:clip(n.scope),license:clip(n.license)}:{}),...(n.assessment?{assessment:Object.fromEntries(["evidence_kind","assessment","scope","uncertainty","attribution","review"].map(k=>[k,clip(n.assessment[k])]))}:{})};
}
const edgeView=e=>({from:e.from,to:e.to,type:e.type,origin:e.origin,predicate:clip(e.predicate,180),source:clip(e.source),status:clip(e.status),attribution:clip(e.attribution)});
export function createCommands(graph){
 function node(id){const n=graph.nodes.get(id);if(!publicNode(n))throw Error("Resource unavailable in public investigation scope");return n}
 function connections(id){node(id);const all=graph.neighbors(id,{historical:true}).filter(v=>publicNode(v.node)&&publicEdge(v.edge));return {items:all.slice(0,20).map(v=>({node:summary(v.node),edge:edgeView(v.edge)})),partial:all.length>20}}
 function execute(name,args){
  if(!Object.hasOwn(schemas,name)||!args||typeof args!=="object"||Array.isArray(args))throw Error("Unknown or invalid command");
  const required=schemas[name].required;
  if(Object.keys(args).length!==required.length||required.some(k=>!Object.hasOwn(args,k)||typeof args[k]!=="string"||!args[k].trim()||args[k].length>(k==="query"?120:700)))throw Error("Invalid command arguments");
  if(name==="nexus_search"){const all=graph.search({query:args.query,historical:true}).filter(publicNode);return {items:all.slice(0,16).map(summary),partial:all.length>16}}
  if(name==="nexus_inspect"){const n=node(args.id);return {node:inspect(n),citations:graph.neighbors(n.id,{historical:true}).filter(v=>publicNode(v.node)&&publicEdge(v.edge)&&v.edge.type==="citation").slice(0,20).map(v=>({node:inspect(v.node),edge:edgeView(v.edge)}))}}
  if(name==="nexus_connections")return connections(args.id);
  if(name==="nexus_compare"){const left=node(args.left),right=node(args.right);return {left:inspect(left),right:inspect(right),relationships:graph.induced([left.id,right.id]).filter(publicEdge).slice(0,12).map(edgeView)}}
 }
 return {execute};
}
