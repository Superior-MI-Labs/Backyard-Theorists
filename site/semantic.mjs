// Session-only, incremental vector retrieval over already indexed public resources.
import {publicNode} from "./commands.mjs";
import {retrievedExcerpt} from "./providers.mjs";
const LIMIT=512,BATCH=8,PER_UPDATE=64;
export const semanticText=n=>publicNode(n)&&["work","version","concept","claim","topic","source","external"].includes(n.type)?[n.label,n.description,retrievedExcerpt(n)?.text,n.key,n.kind].filter(v=>typeof v==="string").join("\n").slice(0,2000):"";
function vector(v){
 if(!Array.isArray(v)||v.length<2||v.length>4096||v.some(x=>typeof x!=="number"||!Number.isFinite(x)))throw Error("Invalid embedding vector");
 const norm=Math.hypot(...v);if(!norm||!Number.isFinite(norm))throw Error("Invalid embedding norm");
 return Float32Array.from(v,x=>x/norm)
}
function cosine(a,b){if(a.length!==b.length)throw Error("Embedding dimensions changed");let dot=0;for(let i=0;i<a.length;i++)dot+=a[i]*b[i];return Math.max(-1,Math.min(1,dot))}
export function createSemanticIndex(graph){
 const entries=new Map();let identity="",dimension=0,busy=false;
 const active=signal=>{if(signal?.aborted)throw Error("Semantic operation cancelled")};
 const current=()=>[...graph.nodes.values()].filter(n=>semanticText(n)).sort((a,b)=>a.id.localeCompare(b.id));
 const prune=()=>{const allowed=new Map(current().slice(0,LIMIT).map(n=>[n.id,semanticText(n)]));for(const [id,e] of entries)if(allowed.get(id)!==e.text)entries.delete(id);return allowed};
 function clear(){if(busy)throw Error("Semantic operation in progress");entries.clear();identity="";dimension=0}
 function status(){const eligible=prune();return {indexed:entries.size,eligible:eligible.size,total:current().length,cap:LIMIT,identity}}
 async function update(model,{signal,onProgress=()=>{}}={}){
  if(busy)throw Error("Semantic operation in progress");busy=true;
  try{
   active(signal);const key=await model.identity(signal);active(signal);if(!key||typeof key!=="string"||key.length>200)throw Error("Invalid model identity");
   if(key!==identity){entries.clear();dimension=0;identity=key}
   const missing=[...prune()].filter(([id])=>!entries.has(id)).slice(0,PER_UPDATE);let added=0;
   for(let i=0;i<missing.length;i+=BATCH){
    active(signal);const batch=missing.slice(i,i+BATCH),raw=await model.embed(batch.map(x=>x[1]),signal);active(signal);
    if(!Array.isArray(raw)||raw.length!==batch.length)throw Error("Embedding count mismatch");
    const vectors=raw.map(vector),d=dimension||vectors[0].length;
    if(vectors.some(v=>v.length!==d))throw Error("Embedding dimensions changed");
    // Re-check the installed model before committing a batch.
    const actual=await model.identity(signal);active(signal);if(actual!==identity){entries.clear();identity="";dimension=0;throw Error("Embedding model changed during indexing")}
    dimension=d;
    batch.forEach(([id,text],j)=>{if(semanticText(graph.nodes.get(id))===text){entries.set(id,{text,vector:vectors[j]});added++}});
    onProgress(status())
   }
   return {...status(),added};
  }finally{busy=false}
 }
 async function search(model,query,{signal}={}){
  if(busy)throw Error("Semantic operation in progress");busy=true;
  try{active(signal);if(typeof query!=="string"||!query.trim()||query.length>500)throw Error("Enter a public semantic query");
   prune();if(!entries.size)throw Error("Build the semantic index first");
   if(await model.identity(signal)!==identity){entries.clear();identity="";dimension=0;throw Error("Embedding model changed; rebuild the index")}
   active(signal);const raw=await model.embed([query],signal);active(signal);
   if(!Array.isArray(raw)||raw.length!==1)throw Error("Embedding count mismatch");
   const q=vector(raw[0]);if(q.length!==dimension)throw Error("Embedding dimensions changed");
   if(await model.identity(signal)!==identity){entries.clear();identity="";dimension=0;throw Error("Embedding model changed; rebuild the index")}
   active(signal);prune();
   return [...entries].map(([id,e])=>({id,similarity:cosine(q,e.vector)})).sort((a,b)=>b.similarity-a.similarity||a.id.localeCompare(b.id)).slice(0,12);
  }finally{busy=false}
 }
 return {update,search,status,clear};
}
