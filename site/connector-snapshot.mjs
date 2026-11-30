// Explicit, loopback-only private connector snapshot projection. No OAuth or network access in the browser.
import {LOCAL_LIMIT} from "./resources.mjs";
export const SNAPSHOT_BYTES=256*1024;
export const connectorImportEnabled=()=>globalThis.isSecureContext===true&&["127.0.0.1","localhost"].includes(globalThis.location?.hostname);
const providers={gmail:"Gmail metadata",drive:"Google Drive metadata"};
const kinds={thread:"Thread",message:"Message",folder:"Cloud folder","cloud-file":"Cloud file"};
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).sort().join("|")===keys.slice().sort().join("|");
const bounded=(v,max)=>typeof v==="string"&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v);
export function snapshotCollection(data,collection=crypto.randomUUID()){
 if(!exact(data,["format","provider","retrieved","partial","resources"])||data.format!=="nexus-private-metadata-v1"||!Object.hasOwn(providers,data.provider)||!bounded(data.retrieved,40)||!Number.isFinite(Date.parse(data.retrieved))||typeof data.partial!=="boolean"||!Array.isArray(data.resources)||data.resources.length>60)throw Error("Invalid private metadata snapshot");
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(collection))throw Error("Invalid collection identity");
 const nodes=[],edges=[],allowed=data.provider==="gmail"?["thread","message"]:["folder","cloud-file"];
 const create=(type,label,description,kind)=>{const n={id:"local:"+collection+":"+nodes.length,type,label,description,resourceKind:kind,connector:data.provider,retrieved:data.retrieved,local:true,collection:"local",collectionId:collection,visibility:"session-private"};nodes.push(n);return n};
 const root=create("local-folder",providers[data.provider],"Imported metadata snapshot · "+(data.partial?"partial":"bounded")+" · "+data.retrieved,"snapshot");
 for(const [i,v] of data.resources.entries()){
  if(!exact(v,["kind","label","parent","description"])||!allowed.includes(v.kind)||!bounded(v.label,180)||!v.label.trim()||!bounded(v.description,1000)||!(v.parent===null||Number.isInteger(v.parent)&&v.parent>=0&&v.parent<i))throw Error("Invalid snapshot resource");
  const parent=v.parent===null?root:nodes[v.parent+1];
  if(parent.type!=="local-folder"||data.provider==="gmail"&&(v.kind==="thread"?parent!==root:parent.resourceKind!=="thread"))throw Error("Invalid snapshot containment");
  const n=create(["thread","folder"].includes(v.kind)?"local-folder":"local-remote",v.label,kinds[v.kind]+" · "+v.description,v.kind);
  edges.push({from:parent.id,to:n.id,type:"local-contains",origin:"local",source:"Imported provider-reported metadata snapshot",attribution:providers[data.provider]});
 }
 if(nodes.length>LOCAL_LIMIT)throw Error("Snapshot exceeds session limit");
 return {collection,root:root.id,nodes,edges,handles:new Map(),connector:data.provider};
}
export async function readSnapshot(file){
 if(!connectorImportEnabled())throw Error("Private connector import requires a loopback-hosted Nexus instance");
 if(!file||file.size>SNAPSHOT_BYTES)throw Error("Snapshot exceeds 256 KiB");
 return snapshotCollection(JSON.parse(await file.text()));
}
