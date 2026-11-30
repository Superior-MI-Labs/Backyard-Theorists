// Public, read-only provider registry. Remote content is untrusted text, never HTML.
const agent="BackyardTheorists/1.0 (https://github.com/Superior-MI-Labs/Backyard-Theorists)";
const MAX_BYTES=2*1024*1024,MAX_RESULTS=12,MAX_NEIGHBORS=20,MAX_CACHE=80;
const cache=new Map(),pending=new Map();
const text=(v,max=600)=>typeof v==="string"?v.slice(0,max):"";
const qid=v=>typeof v==="string"&&/^Q[1-9]\d*$/.test(v);
const pid=v=>typeof v==="string"&&/^P[1-9]\d*$/.test(v);
const pageid=v=>Number.isSafeInteger(Number(v))&&Number(v)>0;
const slug=v=>typeof v==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(v);
const now=()=>new Date().toISOString();
const wiki=(base,params)=>base+"?"+new URLSearchParams({format:"json",formatversion:"2",origin:"*",maxlag:"5",...params});
const wd="https://www.wikidata.org/w/api.php";
const wp="https://en.wikipedia.org/w/api.php";
const dnd="https://www.dnd5eapi.co/api/2014/";
const dndSearchTypes=["spells","monsters","equipment"];
const dndTypes=[...dndSearchTypes,"classes","magic-schools","damage-types","conditions","equipment-categories","races","skills","ability-scores","proficiencies","features","subclasses","traits","languages","alignments","weapon-properties","magic-items"];
export const PROVIDERS={
 wikidata:{label:"Wikidata",license:"CC0 structured data",scope:"General knowledge · entity statements",home:"https://www.wikidata.org/",wiki:true},
 wikipedia:{label:"Wikipedia (English)",license:"CC BY-SA 4.0; see article history and terms",scope:"Articles and linked topics",home:"https://en.wikipedia.org/",wiki:true},
 dnd5e:{label:"D&D 5e SRD (2014)",license:"SRD 5.1 / CC BY 4.0; Wizards of the Coast attribution",scope:"2014 SRD · spells, monsters, equipment",home:"https://www.dnd5eapi.co/"}
};
export const externalId=(provider,key)=>"external:"+provider+":"+key;
export function parseExternal(id){
 const m=/^external:([^:]+):(.+)$/.exec(id||"");if(!m||!Object.hasOwn(PROVIDERS,m[1]))return null;
 const [provider,key]=[m[1],m[2]];
 if(provider==="wikidata"&&!qid(key)||provider==="wikipedia"&&!pageid(key)||provider==="dnd5e"&&!(dndTypes.includes(key.split("/")[0])&&key.split("/").length===2&&slug(key.split("/")[1])))return null;
 return {provider,key};
}
async function request(url,wm=false){
 const u=new URL(url);if(!["www.wikidata.org","en.wikipedia.org","www.dnd5eapi.co"].includes(u.hostname)||u.protocol!=="https:")throw Error("Unregistered endpoint");
 const old=cache.get(url);if(old&&Date.now()-old.time<300000)return old.value;
 if(pending.has(url))return pending.get(url);
 const task=(async()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{
   const r=await fetch(url,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer",headers:wm?{"Api-User-Agent":agent}:{},redirect:"error"});
   if(!r.ok)throw Error("Provider HTTP "+r.status);
   const reader=r.body?.getReader();if(!reader)throw Error("Empty provider response");
   const chunks=[];let total=0;try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX_BYTES){await reader.cancel();throw Error("Provider response exceeds limit")}chunks.push(value)}}finally{reader.releaseLock()}
   const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
   const value=JSON.parse(new TextDecoder().decode(bytes));if(value?.error)throw Error("Provider API error: "+text(value.error.code,80));
   cache.set(url,{time:Date.now(),value});while(cache.size>MAX_CACHE)cache.delete(cache.keys().next().value);return value;
  }finally{clearTimeout(timer)}
 })();pending.set(url,task);try{return await task}finally{pending.delete(url)}
}
const wdCall=p=>request(wiki(wd,p),true);
const wpCall=p=>request(wiki(wp,p),true);
function item(provider,key,label,description="",extra={}){
 const id=externalId(provider,key);if(!parseExternal(id))throw Error("Invalid external identity");
 const p=PROVIDERS[provider],url=provider==="wikidata"?"https://www.wikidata.org/wiki/"+key:provider==="wikipedia"?"https://en.wikipedia.org/?curid="+key:dnd+key;
 return {id,type:"external",label:text(label,180)||key,description:text(description),provider,key,external:true,collection:"external",url,license:p.license,scope:p.scope,retrieved:now(),...extra};
}
function link(from,to,predicate,source,details={}){
 return {from,to,type:"external-link",origin:"external",predicate,source,attribution:PROVIDERS[parseExternal(from)?.provider]?.label||"External provider",status:"provider-reported",...details};
}
const wdNode=(e,id)=>item("wikidata",id,e?.labels?.en?.value||e?.label||id,e?.descriptions?.en?.value||e?.description||"",{revision:e?.lastrevid||null});
const wpNode=p=>item("wikipedia",String(p.pageid),p.title,p.extract||"",{revision:p.lastrevid||null,license:"CC BY-SA 4.0; Wikipedia contributors, article history",qid:qid(p.pageprops?.wikibase_item)?p.pageprops.wikibase_item:null});
const dndNode=(kind,v)=>item("dnd5e",kind+"/"+v.index,v.name,"2014 SRD "+kind,{scope:"D&D 5e · 2014 SRD 5.1 · "+kind,revision:"2014 SRD 5.1"});
export async function searchProvider(provider,query){
 const q=text(query,120).trim();if(!q)return [];
 if(provider==="wikidata"){
  const d=await wdCall({action:"wbsearchentities",search:q,language:"en",uselang:"en",type:"item",limit:MAX_RESULTS});return (d.search||[]).filter(e=>qid(e.id)).slice(0,MAX_RESULTS).map(e=>wdNode(e,e.id));
 }
 if(provider==="wikipedia"){
  const d=await wpCall({action:"query",generator:"search",gsrsearch:q,gsrnamespace:0,gsrlimit:MAX_RESULTS,prop:"info|extracts|pageprops",exintro:1,explaintext:1,exchars:450,exlimit:MAX_RESULTS,ppprop:"wikibase_item"});return (d.query?.pages||[]).filter(p=>pageid(p.pageid)).sort((a,b)=>(a.index||0)-(b.index||0)).slice(0,MAX_RESULTS).map(wpNode)
 }
 if(provider==="dnd5e"){
  const batches=await Promise.all(dndSearchTypes.map(async kind=>({kind,data:await request(dnd+kind+"?"+new URLSearchParams({name:q}))})));
  return batches.flatMap(({kind,data})=>(data.results||[]).filter(x=>slug(x.index)).slice(0,4).map(x=>dndNode(kind,x))).slice(0,MAX_RESULTS)
 }
 throw Error("Unknown provider")
}
export async function expandProvider(id){
 const parsed=parseExternal(id);if(!parsed)throw Error("Unknown external node");
 const {provider,key}=parsed;
 if(provider==="wikidata"){
  let d,partial=false;
  try{d=await wdCall({action:"wbgetentities",ids:key,props:"labels|descriptions|claims|info",languages:"en"})}
  catch(error){
   if(error.message!=="Provider response exceeds limit")throw error;
   partial=true;
   d=await wdCall({action:"wbgetentities",ids:key,props:"labels|descriptions|info",languages:"en"});
   const metadata=d.entities?.[key];if(!metadata||Object.hasOwn(metadata,"missing"))throw Error("Entity unavailable");
   const claims={};
   // Generic structural relationships only when a full entity exceeds our byte budget.
   // Request sequentially to limit provider load. An oversized property is skipped.
   for(const property of ["P31","P279","P361","P527"]){
    try{const p=await wdCall({action:"wbgetclaims",entity:key,property});Object.assign(claims,p.claims||{})}
    catch(error){if(error.message!=="Provider response exceeds limit")throw error}
   }
   d={entities:{[key]:{...metadata,claims}}};
  }
  const e=d.entities?.[key];if(!e||Object.hasOwn(e,"missing"))throw Error("Entity unavailable");
  const root=wdNode(e,key),relations=[],refs=[],statements=[];
  if(partial)root.partialReason="Large entity: preview restricted to instance of, subclass of, part of and has part. Open the source for all statements.";
  for(const [prop,claims] of Object.entries(e.claims||{})){
   if(!pid(prop))continue;
   for(const c of claims||[]){
    if(statements.length>=60)break;
    const value=c.mainsnak?.datavalue?.value,other=value?.id;
    const summary={property:prop,value:qid(other)?other:typeof value==="string"?text(value,300):text(JSON.stringify(value??c.mainsnak?.snaktype),400),rank:c.rank||"normal",qualifiers:text(JSON.stringify(c.qualifiers||{}),1200),references:text(JSON.stringify(c.references||[]),1600),statementId:text(c.id,150)};
    statements.push(summary);
    refs.push(prop);
    if(qid(other)&&other!==key&&c.rank!=="deprecated"&&relations.length<MAX_NEIGHBORS){relations.push({prop,other,summary});refs.push(other)}
   }
   if(statements.length>=60)break;
  }
  const ids=[...new Set(refs)].slice(0,40),lookup=ids.length?(await wdCall({action:"wbgetentities",ids:ids.join("|"),props:"labels|descriptions",languages:"en"})).entities||{}:{};
  root.properties=statements.map(s=>({...s,property:lookup[s.property]?.labels?.en?.value||s.property,value:lookup[s.value]?.labels?.en?.value||s.value}));
  root.description=text(e.descriptions?.en?.value);const nodes=[root],edges=[];
  for(const {prop,other,summary} of relations){const n=wdNode(lookup[other],other);nodes.push(n);edges.push(link(id,n.id,lookup[prop]?.labels?.en?.value||prop,root.url,{providerProperty:prop,rank:summary.rank,qualifiers:summary.qualifiers,references:summary.references,statementId:summary.statementId,revision:root.revision}))}
  return {root:id,nodes,edges,truncated:partial||statements.length>=60||relations.length>=MAX_NEIGHBORS}
 }
 if(provider==="wikipedia"){
  const d=await wpCall({action:"query",pageids:key,prop:"info|extracts|pageprops",exintro:1,explaintext:1,exchars:450,ppprop:"wikibase_item"});
  const p=d.query?.pages?.[0];if(!p||!pageid(p.pageid))throw Error("Article unavailable");
  const root=wpNode(p),nodes=[root],edges=[];
  if(root.qid){const n=wdNode({label:root.label},root.qid);nodes.push(n);edges.push(link(id,n.id,"Wikidata item",root.url,{revision:root.revision}))}
  const links=await wpCall({action:"query",pageids:key,generator:"links",gplnamespace:0,gpllimit:MAX_NEIGHBORS,prop:"info"});
  for(const v of (links.query?.pages||[]).filter(v=>pageid(v.pageid)).slice(0,MAX_NEIGHBORS)){const n=wpNode(v);if(n.id===id)continue;nodes.push(n);edges.push(link(id,n.id,"Article links to",root.url,{revision:root.revision}))}
  return {root:id,nodes,edges,truncated:!!links.continue}
 }
 if(provider==="dnd5e"){
  const [kind,expected]=key.split("/"),v=await request(dnd+key);if(v.index!==expected)throw Error("Unexpected provider identity");const root=dndNode(kind,v),nodes=[root],edges=[];
  const properties=[];for(const k of ["level","range","casting_time","duration","concentration","ritual","size","type","alignment","hit_points","challenge_rating","xp","weight","cost","damage","armor_class"]){if(v[k]!=null)properties.push({property:k.replaceAll("_"," "),value:text(typeof v[k]==="object"?JSON.stringify(v[k]):String(v[k]),300)})}
  root.properties=properties;root.description=text(Array.isArray(v.desc)?v.desc.join("\n"):v.desc,450);
  // Only actual API references within registered 2014 collections become edges.
  for(const [field,value] of Object.entries(v)){
   const list=Array.isArray(value)?value:[value];
   for(const x of list){if(edges.length>=MAX_NEIGHBORS)break;const m=/^\/api\/(?:2014\/)?([a-z-]+)\/([a-z0-9-]+)$/.exec(x?.url||"");if(!m||!dndTypes.includes(m[1])||!slug(m[2]))continue;
    const n=dndNode(m[1],{index:m[2],name:x.name});if(n.id===id)continue;nodes.push(n);edges.push(link(id,n.id,field.replaceAll("_"," "),root.url,{revision:root.revision}))}
  }
  return {root:id,nodes,edges,truncated:edges.length>=MAX_NEIGHBORS}
 }
 throw Error("Unsupported provider")
}
