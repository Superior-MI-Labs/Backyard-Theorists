// Public, read-only provider registry. Remote content is untrusted text, never HTML.
import {referenceMentions} from "./content.mjs";
const agent="BackyardTheorists/1.0 (https://github.com/Superior-MI-Labs/Backyard-Theorists)";
const MAX_BYTES=2*1024*1024,MAX_RESULTS=12,MAX_NEIGHBORS=20,MAX_CACHE=80;
const cache=new Map(),pending=new Map(),lastRequest=new Map(),providerQueues=new Map();
const text=(v,max=600)=>typeof v==="string"?v.slice(0,max):"";
const qid=v=>typeof v==="string"&&/^Q[1-9]\d*$/.test(v);
const pid=v=>typeof v==="string"&&/^P[1-9]\d*$/.test(v);
const pageid=v=>Number.isSafeInteger(Number(v))&&Number(v)>0;
const slug=v=>typeof v==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(v);
const now=()=>new Date().toISOString();
const wiki=(base,params)=>base+"?"+new URLSearchParams({format:"json",formatversion:"2",origin:"*",maxlag:"5",...params});
const wd="https://www.wikidata.org/w/api.php",github="https://api.github.com";
const repoPart=v=>typeof v==="string"&&/^[a-z0-9][a-z0-9_.-]{0,99}$/i.test(v)&&v!=="."&&v!=="..";
const sha=v=>typeof v==="string"&&/^[a-f0-9]{40}$/.test(v);
function repoKey(k){
 const parts=String(k).split("/"),[kind,owner,repo,rev,...path]=parts;
 if(!repoPart(owner)||!repoPart(repo)||owner!==owner.toLowerCase()||repo!==repo.toLowerCase())return false;
 if(kind==="repo")return parts.length===3;
 if(!["dir","file"].includes(kind)||!sha(rev)||!path.length||path.length>20||k.length>580)return false;
 return path.every(s=>{try{const v=decodeURIComponent(s);return v.length>0&&v.length<=255&&v!=="."&&v!==".."&&!/[\/\\\x00-\x1f]/.test(v)&&encodeURIComponent(v)===s}catch{return false}});
}
function webUrl(value){
 if(typeof value!=="string"||value.length>400)return null;
 try{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash||!u.hostname.includes(".")||/^(?:\d+\.|\[)/.test(u.hostname)||/\.(?:local|localhost|internal|test|invalid)$/.test(u.hostname))return null;
 return u.href
 }catch{return null}
}
const videoId=k=>typeof k==="string"&&/^[A-Za-z0-9_-]{11}$/.test(k);
const youtube="https://www.youtube.com";
function youtubeVideo(u){
 if(![youtube,"https://youtube.com","https://m.youtube.com","https://youtu.be"].includes(u.origin)||u.hash)return null;
 const keys=[...u.searchParams.keys()];
 if(keys.some(k=>!["v","t","start","si","feature","list","index"].includes(k))||new Set(keys).size!==keys.length)return null;
 let id;
 if(u.origin==="https://youtu.be"){if(u.searchParams.has("v"))return null;id=/^\/([A-Za-z0-9_-]{11})\/?$/.exec(u.pathname)?.[1]}
 else if(u.pathname==="/watch")id=u.searchParams.get("v");
 else if(!u.searchParams.has("v"))id=/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/.exec(u.pathname)?.[1];
 return videoId(id)?id:null
}
function webKey(k){try{const url=decodeURIComponent(k);return encodeURIComponent(url)===k&&webUrl(url)===url&&k.length<=650}catch{return false}}
const githubSource=k=>{const [kind,owner,repo,rev,...path]=k.split("/"),base="https://github.com/"+owner+"/"+repo;return kind==="repo"?base:base+"/"+(kind==="dir"?"tree":"blob")+"/"+rev+"/"+path.join("/")};

const crossref="https://api.crossref.org/works",tvmaze="https://api.tvmaze.com";
const gbif="https://api.gbif.org/v1/species",epmc="https://www.ebi.ac.uk/europepmc/webservices/rest",openlibrary="https://openlibrary.org";
const epmcKey=k=>/^[A-Z]{2,5}\/[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(k)&&!["undefined","null"].includes(k.split("/")[1]);
const olKey=k=>/^works\/OL[1-9]\d*W$|^authors\/OL[1-9]\d*A$/.test(k);
const doi=v=>typeof v==="string"&&v.length<=240&&/^10\.\d{4,9}\/[!-~]+$/.test(v)&&!/[?#\\%]/.test(v)&&!v.split("/").some(part=>part==="."||part==="..");
const wikiMeta=(label,host,scope)=>({label,license:"CC BY-SA 4.0; see article history and site terms",scope,home:"https://"+host+"/",endpoint:"https://"+host+"/w/api.php",adapter:"mediawiki",valid:numericKey,source:key=>"https://"+host+"/?curid="+key,revisionSource:rev=>"https://"+host+"/?oldid="+encodeURIComponent(rev)});
const numericKey=k=>/^[1-9]\d*$/.test(k)&&pageid(k);
const dnd="https://www.dnd5eapi.co/api/2014/";
const dndSearchTypes=["spells","monsters","equipment"];
const dndTypes=[...dndSearchTypes,"classes","magic-schools","damage-types","conditions","equipment-categories","races","skills","ability-scores","proficiencies","features","subclasses","traits","languages","alignments","weapon-properties","magic-items"];
export const PROVIDERS={
 wikidata:{label:"Wikidata",license:"CC0 structured data",scope:"General knowledge · entity statements",home:"https://www.wikidata.org/",endpoint:wd,adapter:"wikidata",valid:qid,source:key=>"https://www.wikidata.org/wiki/"+key},
 wikipedia:wikiMeta("Wikipedia (English)","en.wikipedia.org","General articles and linked topics"),
 dnd5e:{label:"D&D 5e SRD (2014)",license:"SRD 5.1 / CC BY 4.0; Wizards of the Coast attribution",scope:"2014 SRD · spells, monsters, equipment",home:"https://www.dnd5eapi.co/",endpoint:dnd,adapter:"dnd5e",valid:key=>dndTypes.includes(key.split("/")[0])&&key.split("/").length===2&&slug(key.split("/")[1]),source:key=>dnd+key},
 crossref:{label:"Crossref",license:"Bibliographic metadata and DOI references; full text and abstracts excluded",scope:"Scholarly publications · citation metadata",home:"https://www.crossref.org/",endpoint:crossref,adapter:"crossref",valid:doi,source:key=>"https://doi.org/"+key.split("/").map(encodeURIComponent).join("/")},
 wikibooks:wikiMeta("Wikibooks (English)","en.wikibooks.org","Education · open textbooks"),
 wikivoyage:wikiMeta("Wikivoyage (English)","en.wikivoyage.org","Geography · travel guides"),
 gbif:{label:"GBIF Taxonomy",license:"Checklist-specific rights; see original dataset and GBIF citation guidelines",scope:"Biology · taxonomic name usages",home:"https://www.gbif.org/",endpoint:gbif,adapter:"gbif",valid:numericKey,source:key=>"https://www.gbif.org/species/"+key},
 europepmc:{label:"Europe PMC",license:"Bibliographic metadata only; linked article rights vary",scope:"Life sciences · literature and citations",home:"https://europepmc.org/",endpoint:epmc,adapter:"europepmc",valid:epmcKey,source:key=>"https://europepmc.org/article/"+key},
 openlibrary:{label:"Open Library",license:"Bibliographic metadata; linked works and covers have separate rights",scope:"Books · authors and literary works",home:openlibrary+"/",endpoint:openlibrary,adapter:"openlibrary",valid:olKey,source:key=>openlibrary+"/"+key},
 github:{label:"GitHub public repositories",license:"Repository-specific license; metadata and bounded source excerpts",scope:"Software · public repositories and versioned files",home:"https://github.com/",endpoint:github,adapter:"github",valid:repoKey,source:githubSource,revisionSource:(rev,key)=>key.startsWith("repo/")&&sha(rev)?githubSource(key)+"/tree/"+rev:githubSource(key)},
 youtube:{label:"YouTube",license:"Video and metadata rights remain with their respective owners; playback via official player",scope:"Public video locator and explicitly retrieved oEmbed metadata",home:youtube+"/",endpoint:youtube+"/oembed",adapter:"youtube",searchable:false,valid:videoId,source:key=>youtube+"/watch?v="+key},
 "web-link":{label:"Public web reference",license:"Linked site rights apply; no page content retrieved",scope:"Public HTTPS locator · link only",home:"https://www.wikimedia.org/",endpoint:wd,adapter:"link",searchable:false,valid:webKey,source:key=>decodeURIComponent(key)},
 tvmaze:{label:"TVmaze",license:"CC BY-SA · TVmaze attribution; metadata only",scope:"Television · shows, seasons and episodes",home:"https://www.tvmaze.com/",endpoint:tvmaze,adapter:"tvmaze",valid:key=>/^(show|season|episode)\/[1-9]\d*$/.test(key)&&numericKey(key.split("/")[1]),source:key=>tvmaze+"/"+key.split("/")[0]+"s/"+key.split("/")[1]}
};
// Provider support is distinct from a session's explicit permission to use it.
export function providerOperations(id){
 if(!Object.hasOwn(PROVIDERS,id))return [];
 const p=PROVIDERS[id];
 return [...(p.searchable!==false?["search"]:[]),...(p.adapter!=="link"?["retrieve"]:[])];
}
export const externalId=(provider,key)=>"external:"+provider+":"+key;
export function parseExternal(id){
 const m=/^external:([^:]+):(.+)$/.exec(id||"");if(!m||!Object.hasOwn(PROVIDERS,m[1]))return null;
 const [provider,key]=[m[1],m[2]];
 if(!PROVIDERS[provider].valid(key))return null;
 return {provider,key};
}
async function request(url,wm=false){
 const u=new URL(url);if(!Object.values(PROVIDERS).some(p=>new URL(p.endpoint).origin===u.origin)||u.protocol!=="https:"||u.username||u.password)throw Error("Unregistered endpoint");
 const old=cache.get(url);if(old&&Date.now()-old.time<300000)return old.value;
 if(pending.has(url))return pending.get(url);
 const task=(async()=>{
  // Open Library documents a low-volume, unauthenticated API budget. Serialize requests there.
  if(u.origin===openlibrary){
   const previous=providerQueues.get(u.origin)||Promise.resolve();
   let release;const turn=new Promise(resolve=>{release=resolve});
   providerQueues.set(u.origin,previous.then(()=>turn));await previous;
   const wait=Math.max(0,1100-(Date.now()-(lastRequest.get(u.origin)||0)));
   if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
   lastRequest.set(u.origin,Date.now());release();
  }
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
const wikiCall=(provider,p)=>request(wiki(PROVIDERS[provider].endpoint,p),true);
const wikiArticleProps=provider=>provider==="wikipedia"?{prop:"info|extracts|pageprops",exintro:1,explaintext:1,exchars:450,ppprop:"wikibase_item"}:{prop:"info|pageprops",ppprop:"wikibase_item"};
export const providerSource=(n)=>PROVIDERS[n.provider]?.revisionSource&&n.revision?PROVIDERS[n.provider].revisionSource(n.revision,n.key):PROVIDERS[n.provider]?.source(n.key);
function item(provider,key,label,description="",extra={}){
 const id=externalId(provider,key);if(!parseExternal(id))throw Error("Invalid external identity");
 const p=PROVIDERS[provider],url=p.source(key);
 return {id,type:"external",label:text(label,180)||key,description:text(description),provider,key,external:true,collection:"external",url,license:p.license,scope:p.scope,retrieved:now(),...extra};
}
function link(from,to,predicate,source,details={}){
 return {from,to,type:"external-link",origin:"external",predicate,source,attribution:PROVIDERS[parseExternal(from)?.provider]?.label||"External provider",status:"provider-reported",...details};
}
const wdNode=(e,id)=>item("wikidata",id,e?.labels?.en?.value||e?.label||id,e?.descriptions?.en?.value||e?.description||"",{revision:e?.lastrevid||null});
const githubNode=v=>{const key="repo/"+String(v.full_name||"").toLowerCase();return item("github",key,v.full_name,v.description||"",{resourceKind:"repository",properties:[{property:"Default branch",value:text(v.default_branch,150)},{property:"Language",value:text(v.language,100)},{property:"License",value:text(v.license?.spdx_id||"Not supplied",150)},{property:"Repository ID",value:String(v.id||"Not supplied")}]})};
function githubChild(owner,repo,rev,v){
 if(!["dir","file"].includes(v.type)||typeof v.path!=="string")return null;
 const key=v.type+"/"+owner+"/"+repo+"/"+rev+"/"+v.path.split("/").map(encodeURIComponent).join("/");
 if(!repoKey(key))return null;
 return item("github",key,v.name||v.path,v.type==="dir"?"Repository directory":"Repository file · "+(Number.isSafeInteger(v.size)?v.size+" bytes":"size unavailable"),{resourceKind:v.type==="dir"?"directory":"file",revision:rev,properties:[{property:"Path",value:text(v.path,400)},{property:"Git object",value:text(v.sha,40)},{property:"Bytes",value:String(v.size??"Not supplied")} ]})
}
async function publicRepository(owner,repo){
 const v=await request(github+"/repos/"+owner+"/"+repo);
 if(v.private!==false||String(v.full_name||"").toLowerCase()!==owner+"/"+repo)throw Error("Public repository identity unavailable");
 return v;
}
const githubPathReference=(key)=>{const [kind,,,rev,...path]=key.split("/");return item("github",key,decodeURIComponent(path.at(-1)),"Commit-pinned repository locator; path contents not retrieved",{resourceKind:kind==="dir"?"directory":"file",revision:rev})};
async function taxonomyRecord(key){const v=await request(gbif+"/"+key);if(String(v.key)!==key)throw Error("Unexpected taxonomy identity");return v}
async function libraryRecord(key){const v=await request(openlibrary+"/"+key+".json");if(String(v.key||"").replace(/^\//,"")!==key)throw Error("Unexpected catalog identity");return v}
async function dndRecord(key){const v=await request(dnd+key);if(v.index!==key.split("/")[1])throw Error("Unexpected provider identity");return v}
async function televisionRecord(key,{includeShow=false}={}){const endpoint=PROVIDERS.tvmaze.source(key),v=await request(endpoint+(includeShow?"?embed=show":""));if(String(v?.id)!==key.split("/")[1])throw Error("Unexpected TVmaze identity");return {v,endpoint}}
async function literatureRecord(key){
  const [src,num]=key.split("/");
  const exact=n=>n?.source===src&&String(n.id)===num;
  const results=v=>Array.isArray(v?.resultList?.result)?v.resultList.result:Array.isArray(v?.result)?v.result:[v?.result||v];
  let match=null,searchOnly=false;
  try{const v=await request(epmc+"/article/"+key+"?"+new URLSearchParams({format:"json",resultType:"lite"}));match=results(v).find(exact)}catch{}
  if(!match){try{const v=await request(epmc+"/search?"+new URLSearchParams({query:"EXT_ID:"+num+" AND SRC:"+src,format:"json",resultType:"lite",pageSize:"5"}));match=results(v).find(exact)}catch{}}
  // A recent search response already contains source-identified bibliographic metadata.
  // Never substitute a different publication when the exact detail request fails.
  if(!match){for(const [url,c] of cache){if(!url.startsWith(epmc+"/search?")||Date.now()-c.time>=300000)continue;match=results(c.value).find(exact);if(match){searchOnly=true;break}}}
  if(!match)throw Error("Article unavailable for "+key);
  return {match,searchOnly};
}
const youtubeNode=key=>item("youtube",key,"YouTube video · "+key,"Video locator only; metadata not retrieved",{resourceKind:"video"});
export function youtubeEmbed(n){
 const p=parseExternal(n?.id);return !n?.local&&n?.visibility!=="session-private"&&p?.provider==="youtube"&&n.provider==="youtube"&&n.key===p.key?"https://www.youtube-nocookie.com/embed/"+p.key:null
}
function youtubeAuthor(value){
 try{const u=new URL(value);if(![youtube,"https://youtube.com"].includes(u.origin)||u.username||u.password||u.search||u.hash||!/^\/(?:channel\/UC[A-Za-z0-9_-]{22}|@[A-Za-z0-9_.-]{1,100}|(?:user|c)\/[A-Za-z0-9_.-]{1,100})\/?$/.test(u.pathname))return null;return youtube+u.pathname.replace(/\/$/,"")}catch{return null}
}
function webNode(url){
 const channel=youtubeAuthor(url),u=new URL(url);
 return item("web-link",encodeURIComponent(url),u.hostname+u.pathname,channel?"YouTube channel locator; channel contents not retrieved":"External HTTPS link; page not retrieved",{resourceKind:channel?"channel":"webpage"});
}
// Identify a video from a strict locator without fetching it or normalizing arbitrary query values.
// Generic references continue to use the credential/query/fragment-free public URL policy.
function publicReferenceNode(value){
 try{
  const u=new URL(value);
  if(!u.username&&!u.password&&!u.port&&[...u.searchParams.keys()].every(k=>k==="v")){
   const video=youtubeVideo(u);if(video)return youtubeNode(video)
  }
 }catch{}
 const url=webUrl(value);return url&&webKey(encodeURIComponent(url))?webNode(url):null;
}
export async function resolvePublicUrl(value){
 // Only explicit public URL entry; no arbitrary HTTP requests, URL forwarding or credential access.
 const raw=String(value||"").trim();let u;try{u=new URL(raw)}catch{throw Error("Enter a public HTTPS URL")}
 if(u.protocol!=="https:"||u.username||u.password||u.port)throw Error("Only public HTTPS URLs without credentials are supported");
 const video=youtubeVideo(u);if(video)return youtubeNode(video);
 if(u.hostname==="github.com"&&!u.search&&!u.hash){
  const parts=u.pathname.split("/").slice(1);if(parts.at(-1)==="")parts.pop();
  const [owner,repo,kind,rev,...path]=parts;
  if(parts.length===2&&parts.every(repoPart))return githubNode(await publicRepository(owner.toLowerCase(),repo.toLowerCase()));
  if(repoPart(owner)&&repoPart(repo)&&["blob","tree"].includes(kind)&&sha(rev)&&path.length){
   const key=(kind==="blob"?"file":"dir")+"/"+owner.toLowerCase()+"/"+repo.toLowerCase()+"/"+rev+"/"+path.join("/");
   if(!repoKey(key))throw Error("Invalid commit-pinned repository path");
   await publicRepository(owner.toLowerCase(),repo.toLowerCase());
   return githubPathReference(key);
  }
 }
 for(const [provider,p] of Object.entries(PROVIDERS)){
  if(p.adapter!=="mediawiki"||u.origin!==new URL(p.endpoint).origin)continue;
  const title=u.pathname.startsWith("/wiki/")&&!u.search?decodeURIComponent(u.pathname.slice(6)):null,curid=u.pathname==="/"&&u.searchParams.size===1&&numericKey(u.searchParams.get("curid"))?u.searchParams.get("curid"):null;
  if(u.hash||(!title&&!curid))break;
  if(title&&title.length>300)throw Error("Article title exceeds limit");
  const v=await wikiCall(provider,{action:"query",...(curid?{pageids:curid}:{titles:title,redirects:1}),...wikiArticleProps(provider)});
  const page=v.query?.pages?.[0];if(!page||!pageid(page.pageid)||page.missing)throw Error("Article unavailable");return wikiNode(provider,page)
 }
 if(u.hostname==="www.wikidata.org"&&!u.search&&!u.hash&&/^\/wiki\/Q[1-9]\d*$/.test(u.pathname)){const k=u.pathname.split("/").at(-1),v=await wdCall({action:"wbgetentities",ids:k,props:"labels|descriptions|info",languages:"en"});if(!v.entities?.[k]||v.entities[k].missing!==undefined)throw Error("Wikidata entity unavailable");return wdNode(v.entities[k],k)}
 if(u.hostname==="doi.org"&&!u.search&&!u.hash){const k=decodeURIComponent(u.pathname.slice(1)).toLowerCase();if(doi(k)){const v=await request(crossref+"/"+k.split("/").map(encodeURIComponent).join("/"));if(String(v.message?.DOI||"").toLowerCase()!==k)throw Error("DOI unavailable");return crossrefNode(v.message)}}
 if(!u.search&&!u.hash){
  const taxonomy=/^\/species\/([1-9]\d*)\/?$/.exec(u.pathname);
  if(u.origin==="https://www.gbif.org"&&taxonomy&&numericKey(taxonomy[1]))return gbifNode(await taxonomyRecord(taxonomy[1]));
  const library=/^\/(works\/OL[1-9]\d*W|authors\/OL[1-9]\d*A)\/?$/.exec(u.pathname);
  if(u.origin===openlibrary&&library)return olNode(library[1],await libraryRecord(library[1]));
  // Resolve only exact provider-native IDs, not arbitrary API paths or user-supplied queries.
  const rules=/^\/api\/2014\/([a-z-]+\/[a-z0-9-]+)\/?$/.exec(u.pathname);
  if(u.origin===new URL(dnd).origin&&rules&&PROVIDERS.dnd5e.valid(rules[1]))return dndNode(rules[1].split("/")[0],await dndRecord(rules[1]));
  const television=/^\/(shows|seasons|episodes)\/([1-9]\d*)\/?$/.exec(u.pathname);
  if(u.origin===tvmaze&&television&&numericKey(television[2])){const kind=television[1].slice(0,-1),{v}=await televisionRecord(kind+"/"+television[2]);return tvNode(kind,v)}
  const article=/^\/article\/([A-Z]{2,5}\/[A-Za-z0-9][A-Za-z0-9._-]{0,100})\/?$/.exec(u.pathname);
  if(u.origin==="https://europepmc.org"&&article&&epmcKey(article[1])){const {match,searchOnly}=await literatureRecord(article[1]),n=epmcNode(match);if(searchOnly)n.partialReason="Exact article detail unavailable; displaying matching recent search metadata.";return n}
 }
 const url=webUrl(raw);if(!url||!webKey(encodeURIComponent(url)))throw Error("Unsupported public URL. Generic links must not contain credentials, query parameters, fragments or local addresses.");
 return webNode(url)
}
const wikiNode=(provider,p)=>item(provider,String(p.pageid),p.title,p.extract||"",{revision:p.lastrevid||null,qid:qid(p.pageprops?.wikibase_item)?p.pageprops.wikibase_item:null});
const dndNode=(kind,v)=>item("dnd5e",kind+"/"+v.index,v.name,"2014 SRD "+kind,{scope:"D&D 5e · 2014 SRD 5.1 · "+kind,revision:"2014 SRD 5.1"});
const crossrefNode=(v)=>{const key=String(v.DOI||"").toLowerCase();return item("crossref",key,v.title?.[0]||key,[v["container-title"]?.[0],v.published?.["date-parts"]?.[0]?.join("-"),v.type].filter(Boolean).join(" · "),{metadataUpdated:v.indexed?.["date-time"]||null,properties:[{property:"DOI",value:key},{property:"Authors",value:text((v.author||[]).slice(0,20).map(a=>a.name||[a.given,a.family].filter(Boolean).join(" ")).join("; "),600)},{property:"Publication type",value:text(v.type)},{property:"Publisher",value:text(v.publisher)},{property:"Cited by (provider count)",value:String(v["is-referenced-by-count"]??"Not supplied")}]})};
const tvNode=(kind,v)=>item("tvmaze",kind+"/"+v.id,v.name||(kind==="season"?"Season "+v.number:kind==="episode"?"Episode "+(v.number??v.id):"TV show "+v.id),[v.premiered||v.premiereDate||v.airdate,v.type,v.language].filter(Boolean).join(" · "),{resourceKind:kind==="show"?"series":kind,properties:Object.entries({Type:v.type,Language:v.language,Genres:v.genres?.join?.(", "),Status:v.status,Premiere:v.premiered||v.premiereDate,Season:kind==="episode"?v.season:kind==="season"?v.number:undefined,Episode:kind==="episode"?v.number:undefined,"Air date":v.airdate,"Runtime (minutes)":v.runtime,Ended:v.ended||v.endDate}).filter(([,v])=>v!=null).map(([property,value])=>({property,value:text(String(value),200)}))});
const gbifNode=v=>item("gbif",String(v.key),v.canonicalName||v.scientificName||v.name,[v.rank,v.taxonomicStatus].filter(Boolean).join(" · "),{properties:Object.entries({"Scientific name":v.scientificName,Rank:v.rank,"Taxonomic status":v.taxonomicStatus,"Checklist dataset":v.datasetKey,Kingdom:v.kingdom,Family:v.family}).filter(([,v])=>v!=null).map(([property,value])=>({property,value:text(String(value),300)})),datasetKey:text(v.datasetKey,40)});
const epmcNode=v=>item("europepmc",v.source+"/"+v.id,v.title||v.id,[v.journalTitle,v.pubYear].filter(Boolean).join(" · "),{properties:Object.entries({Authors:v.authorString,Journal:v.journalTitle,Year:v.pubYear,DOI:v.doi,"Publication type":v.pubType,"Cited by (provider count)":v.citedByCount}).filter(([,v])=>v!=null).map(([property,value])=>({property,value:text(String(value),600)})),doi:doi(String(v.doi||"").toLowerCase())?v.doi.toLowerCase():null});
const olNode=(key,v)=>item("openlibrary",key,v.title||v.name||key,[v.first_publish_year,v.author_name?.join(", ")].filter(Boolean).join(" · "),{revision:v.revision?String(v.revision):null,properties:Object.entries({Authors:v.author_name?.join(", "), "First publication year":v.first_publish_year,"Edition count":v.edition_count}).filter(([,v])=>v!=null).map(([property,value])=>({property,value:text(String(value),500)}))});
export async function searchProvider(provider,query){
 const q=text(query,120).trim();if(!q)return [];
 if(provider==="github"){
  if(/^https:\/\/github\.com\//i.test(q))return [await resolvePublicUrl(q)];
  const d=await request(github+"/search/repositories?"+new URLSearchParams({q:q+" is:public",per_page:String(MAX_RESULTS)}));
  return (d.items||[]).filter(v=>!v.private&&repoKey("repo/"+String(v.full_name||"").toLowerCase())).slice(0,MAX_RESULTS).map(githubNode)
 }
 if(provider==="wikidata"){
  const d=await wdCall({action:"wbsearchentities",search:q,language:"en",uselang:"en",type:"item",limit:MAX_RESULTS});return (d.search||[]).filter(e=>qid(e.id)).slice(0,MAX_RESULTS).map(e=>wdNode(e,e.id));
 }
 if(PROVIDERS[provider]?.adapter==="mediawiki"){
  const d=await wikiCall(provider,{action:"query",generator:"search",gsrsearch:q,gsrnamespace:0,gsrlimit:MAX_RESULTS,...wikiArticleProps(provider),...(provider==="wikipedia"?{exlimit:MAX_RESULTS}:{})});return (d.query?.pages||[]).filter(p=>pageid(p.pageid)).sort((a,b)=>(a.index||0)-(b.index||0)).slice(0,MAX_RESULTS).map(p=>wikiNode(provider,p))
 }
 if(provider==="dnd5e"){
  const batches=await Promise.all(dndSearchTypes.map(async kind=>({kind,data:await request(dnd+kind+"?"+new URLSearchParams({name:q}))})));
  return batches.flatMap(({kind,data})=>(data.results||[]).filter(x=>slug(x.index)).slice(0,4).map(x=>dndNode(kind,x))).slice(0,MAX_RESULTS)
 }
 if(PROVIDERS[provider]?.adapter==="crossref"){
  const d=await request(crossref+"?"+new URLSearchParams({"query.bibliographic":q,rows:String(MAX_RESULTS),select:"DOI,title,container-title,published,type,author,publisher,is-referenced-by-count,indexed"}));
  return (d.message?.items||[]).filter(v=>doi(String(v.DOI||"").toLowerCase())).slice(0,MAX_RESULTS).map(crossrefNode);
 }
 if(PROVIDERS[provider]?.adapter==="tvmaze"){
  const d=await request(tvmaze+"/search/shows?"+new URLSearchParams({q}));
  return (Array.isArray(d)?d:[]).map(v=>v.show).filter(v=>numericKey(String(v?.id))).slice(0,MAX_RESULTS).map(v=>tvNode("show",v));
 }
 if(provider==="gbif"){
  const v=await request(gbif+"/search?"+new URLSearchParams({q,limit:String(MAX_RESULTS)}));
  return (v.results||[]).filter(n=>numericKey(String(n.key))).slice(0,MAX_RESULTS).map(gbifNode);
 }
 if(provider==="europepmc"){
  const v=await request(epmc+"/search?"+new URLSearchParams({query:q,format:"json",resultType:"lite",pageSize:String(MAX_RESULTS)}));
  return (v.resultList?.result||[]).filter(n=>epmcKey(n.source+"/"+n.id)).slice(0,MAX_RESULTS).map(epmcNode);
 }
 if(provider==="openlibrary"){
  const v=await request(openlibrary+"/search.json?"+new URLSearchParams({q,limit:String(MAX_RESULTS),fields:"key,title,author_name,author_key,first_publish_year,edition_count"}));
  return (v.docs||[]).filter(n=>olKey(String(n.key||"").replace(/^\//,""))).slice(0,MAX_RESULTS).map(n=>olNode(n.key.replace(/^\//,""),n));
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
 if(PROVIDERS[provider]?.adapter==="mediawiki"){
  const d=await wikiCall(provider,{action:"query",pageids:key,...wikiArticleProps(provider)});
  const p=d.query?.pages?.[0];if(!p||!pageid(p.pageid))throw Error("Article unavailable");
  const root=wikiNode(provider,p),nodes=[root],edges=[];
  if(root.qid){const n=wdNode({label:root.label},root.qid);nodes.push(n);edges.push(link(id,n.id,"Wikidata item",root.url,{revision:root.revision}))}
  const links=await wikiCall(provider,{action:"query",pageids:key,generator:"links",gplnamespace:0,gpllimit:MAX_NEIGHBORS,prop:"info"});
  for(const v of (links.query?.pages||[]).filter(v=>pageid(v.pageid)).slice(0,MAX_NEIGHBORS)){const n=wikiNode(provider,v);if(n.id===id)continue;nodes.push(n);edges.push(link(id,n.id,"Article links to",root.url,{revision:root.revision}))}
  // Outbound links are locators only, never followed automatically.
  let partial=!!links.continue;
  try{const outbound=await wikiCall(provider,{action:"query",pageids:key,prop:"extlinks",ellimit:"10",elprotocol:"https"});
   for(const v of (outbound.query?.pages?.[0]?.extlinks||[]).slice(0,10)){const url=webUrl(v.url||v["*"]);if(!url||!webKey(encodeURIComponent(url)))continue;const n=webNode(url);nodes.push(n);edges.push(link(id,n.id,"Article links to external website",root.url,{revision:root.revision}))}
   partial=partial||!!outbound.continue;
  }catch{partial=true;root.partialReason="Outbound website links unavailable; article relationships retained."}
  return {root:id,nodes,edges,truncated:partial}
 }
 if(provider==="dnd5e"){
  const [kind]=key.split("/"),v=await dndRecord(key);const root=dndNode(kind,v),nodes=[root],edges=[];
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
 if(PROVIDERS[provider]?.adapter==="crossref"){
  const data=await request(crossref+"/"+key.split("/").map(encodeURIComponent).join("/"));const v=data.message;
  if(String(v?.DOI||"").toLowerCase()!==key)throw Error("Unexpected DOI identity");
  const root=crossrefNode(v),nodes=[root],edges=[],refs=(v.reference||[]).filter(x=>doi(String(x.DOI||"").toLowerCase()));
  for(const x of refs.slice(0,MAX_NEIGHBORS)){const k=x.DOI.toLowerCase();if(k===key)continue;
   const n=item("crossref",k,x["article-title"]||x["volume-title"]||k,[x["journal-title"],x.year].filter(Boolean).join(" · "));
   nodes.push(n);edges.push(link(id,n.id,"Cites (deposited DOI reference)",root.url,{metadataUpdated:root.metadataUpdated,referenceKey:text(x.key,120)}))
  }
  return {root:id,nodes,edges,truncated:(v.reference||[]).length>edges.length}
 }
 if(PROVIDERS[provider]?.adapter==="tvmaze"){
  const [kind]=key.split("/"),{v,endpoint}=await televisionRecord(key,{includeShow:kind==="episode"});
  const root=tvNode(kind,v),nodes=[root],edges=[];
  let partial=false;
  const add=(n,predicate)=>{if(!nodes.some(x=>x.id===n.id)){nodes.push(n);edges.push(link(id,n.id,predicate,root.url))}};
  if(kind==="season"){
   const show=/^https?:\/\/api\.tvmaze\.com\/shows\/([1-9]\d*)$/.exec(v._links?.show?.href||"");
   if(show&&numericKey(show[1]))add(item("tvmaze","show/"+show[1],v._links.show.name||"Show "+show[1],"Series locator",{resourceKind:"series"}),"Season of");
   else partial=true;
  }
  if(kind==="episode"){
   const show=v._embedded?.show;
   if(numericKey(String(show?.id)))add(tvNode("show",show),"Episode of series");
   else{partial=true;root.partialReason="Parent series metadata unavailable."}
   return {root:id,nodes,edges,truncated:partial}
  }
  const childKind=kind==="show"?"season":"episode",predicate=kind==="show"?"Has season":"Has episode";
  try{
   const all=await request(endpoint+"/"+childKind+"s");
   if(!Array.isArray(all))throw Error("Unexpected TVmaze collection");
   for(const child of all){
    if(edges.length>=MAX_NEIGHBORS){partial=true;break}
    if(!numericKey(String(child?.id))||(kind==="season"&&Number.isInteger(v.number)&&child.season!==v.number)){partial=true;continue}
    add(tvNode(childKind,child),predicate);
   }
  }catch{partial=true;root.partialReason=(kind==="show"?"Season":"Episode")+" list unavailable; retrieved metadata retained."}
  return {root:id,nodes,edges,truncated:partial}
 }
 if(provider==="gbif"){
  const v=await taxonomyRecord(key);
  const root=gbifNode(v),nodes=[root],edges=[];
  for(const [field,label,name] of [["parentKey","Parent taxon",v.parent],["acceptedKey","Accepted taxon",v.accepted],["genusKey","Genus",v.genus],["familyKey","Family",v.family],["orderKey","Order",v.order],["classKey","Class",v.class],["phylumKey","Phylum",v.phylum],["kingdomKey","Kingdom",v.kingdom]]){
   const k=String(v[field]);if(!numericKey(k)||k===key)continue;
   const n=item("gbif",k,name||"Taxon "+k,"GBIF taxonomic usage");nodes.push(n);edges.push(link(id,n.id,label,root.url,{datasetKey:root.datasetKey}))
  }
  return {root:id,nodes,edges,truncated:false}
 }
 if(provider==="europepmc"){
  const {match,searchOnly}=await literatureRecord(key);
  const root=epmcNode(match),nodes=[root],edges=[];
  if(searchOnly)root.partialReason="Exact article detail unavailable; displaying matching recent search metadata.";
  if(root.doi){const n=item("crossref",root.doi,root.label,"DOI cross-reference; Crossref coverage not guaranteed");nodes.push(n);edges.push(link(id,n.id,"DOI cross-reference (Crossref lookup)",root.url))}
  // Europe PMC's references endpoint only exposes matched references for eligible articles.
  let partial=searchOnly;
  try{
   const refs=await request(epmc+"/"+key+"/references?"+new URLSearchParams({format:"json",pageSize:String(MAX_NEIGHBORS),page:"1"}));
   for(const v of (refs.referenceList?.reference||[]).slice(0,MAX_NEIGHBORS)){
    if(!epmcKey(v.source+"/"+v.id)||v.source+"/"+v.id===key)continue;const n=epmcNode(v);nodes.push(n);edges.push(link(id,n.id,"Cites (matched reference)",root.url))
   }
   partial=partial||Number(refs.hitCount||0)>(refs.referenceList?.reference||[]).filter(v=>epmcKey(v.source+"/"+v.id)).length;
  }catch(error){partial=true;root.partialReason=(root.partialReason?root.partialReason+" ":"")+"Reference lookup unavailable; bibliographic metadata retained."}
  return {root:id,nodes,edges,truncated:partial}
 }
 if(provider==="openlibrary"){
  const v=await libraryRecord(key);
  const root=olNode(key,v),nodes=[root],edges=[];
  if(key.startsWith("works/")){
   for(const a of (v.authors||[]).slice(0,MAX_NEIGHBORS)){const k=String(a.author?.key||a.key||"").replace(/^\//,"");if(!olKey(k)||!k.startsWith("authors/"))continue;
    const n=item("openlibrary",k,k.split("/")[1],"Catalog author record");nodes.push(n);edges.push(link(id,n.id,"Authored by (catalog)",root.url))}
  }else{
   const d=await request(openlibrary+"/"+key+"/works.json?limit="+MAX_NEIGHBORS);
   for(const v of (d.entries||[]).slice(0,MAX_NEIGHBORS)){const k=String(v.key||"").replace(/^\//,"");if(!olKey(k)||!k.startsWith("works/"))continue;
    const n=olNode(k,v);nodes.push(n);edges.push(link(id,n.id,"Catalog work by author",root.url))}
   return {root:id,nodes,edges,truncated:Number(d.size||0)>edges.length}
  }
  return {root:id,nodes,edges,truncated:(v.authors||[]).length>edges.length}
 }
 if(provider==="github"){
  const [kind,owner,repo,rev,...path]=key.split("/"),base=github+"/repos/"+owner+"/"+repo;
  let root,commit=rev;
  if(kind==="repo"){
   const v=await publicRepository(owner,repo);
   root=githubNode(v);if(!v.default_branch)throw Error("Repository has no default branch");
   const branch=await request(base+"/branches/"+encodeURIComponent(v.default_branch));commit=branch.commit?.sha;if(!sha(commit))throw Error("Unable to resolve repository revision");
   root.revision=commit;
  }else {await publicRepository(owner,repo);root=githubPathReference(key);root.description=kind==="dir"?"Repository directory":"Repository file"}
  const data=await request(base+"/contents"+(path.length?"/"+path.join("/"):"")+"?"+new URLSearchParams({ref:commit}));
  const nodes=[root],edges=[];
  if(kind==="file"){
   if(data.type!=="file"||data.path!==path.map(decodeURIComponent).join("/"))throw Error("File identity unavailable");
   root.properties=[{property:"Path",value:text(data.path,400)},{property:"Git object",value:text(data.sha,40)},{property:"Size",value:String(data.size??"Not supplied")}];
   // Inert, bounded UTF-8 excerpt, only from explicit file retrieval; no raw host, download or execution.
   if(Number.isSafeInteger(data.size)&&data.size<=65536&&data.encoding==="base64"&&typeof data.content==="string"&&data.content.length<=100000&&/\.(?:md|txt|json|ya?ml|py|js|mjs|ts|css|html|xml|csv|rs|go|c|h|cpp|java|sh)$/i.test(data.path)){
    try{const bytes=Uint8Array.from(atob(data.content.replace(/\s/g,"")),c=>c.charCodeAt(0)),decoded=new TextDecoder("utf-8",{fatal:true}).decode(bytes);if(!decoded.includes("\u0000")){root.previewText=decoded.slice(0,12000);root.previewPartial=decoded.length>12000}}catch{}
   }
   // Literal mentions in the exact retrieved excerpt become inert locators, not fetched targets.
   // Never normalize a query-bearing URL into an apparently public destination.
   const seen=new Set();
   const refs=referenceMentions(root.previewText||"");
   let omitted=false;
   for(const ref of refs){
    // If the excerpt cuts a token at the boundary, do not create a possibly wrong destination.
    if(root.previewPartial&&!/\s|[<>"\x60]/.test(root.previewText.slice(ref.offset+ref.value.length))){omitted=true;continue}
    const candidate=doi(ref.value)?("https://doi.org/"+ref.value):ref.value;
    const n=publicReferenceNode(candidate);if(!n||n.id===id||n.url===providerSource(root))continue;
    if(seen.has(n.id))continue;
    if(edges.length>=MAX_NEIGHBORS){omitted=true;break}
    seen.add(n.id);
    nodes.push(n);edges.push(link(id,n.id,"Literal reference in retrieved file",providerSource(root),{revision:root.revision,referenceOffset:ref.offset,referenceKind:"literal-mention"}));
   }
   return {root:id,nodes,edges,truncated:!root.previewText||root.previewPartial===true||refs.length>=24||omitted}
  }
  if(!Array.isArray(data))throw Error("Directory unavailable");
  for(const entry of data.slice(0,MAX_NEIGHBORS)){const prefix=path.length?path.map(decodeURIComponent).join("/")+"/":"";if(typeof entry.path!=="string"||!entry.path.startsWith(prefix)||entry.path.slice(prefix.length).includes("/"))continue;const n=githubChild(owner,repo,commit,entry);if(!n)continue;nodes.push(n);edges.push(link(id,n.id,"Repository contains",githubSource(key),{revision:commit}))}
  return {root:id,nodes,edges,truncated:data.length>MAX_NEIGHBORS}
 }
 if(provider==="youtube"){
  const root=youtubeNode(key),nodes=[root],edges=[];
  const data=await request(youtube+"/oembed?"+new URLSearchParams({url:root.url,format:"json"}));
  if(data.type!=="video"||typeof data.title!=="string"||!data.title.trim())throw Error("Video metadata unavailable");
  root.label=text(data.title,180);root.description="YouTube video · public oEmbed metadata (not a transcript or video analysis)";
  root.properties=[{property:"Video ID",value:key},{property:"Creator (provider-reported)",value:text(data.author_name,180)}];
  const author=youtubeAuthor(data.author_url);
  if(author&&webKey(encodeURIComponent(author))){
   const n=webNode(author);n.label=text(data.author_name,180)||n.label;n.description="Creator URL reported by YouTube oEmbed; channel contents not retrieved";n.properties=[{property:"Reported creator name (video metadata)",value:text(data.author_name,180)}];nodes.push(n);
   edges.push(link(id,n.id,"Creator link reported by YouTube",root.url))
  }
  return {root:id,nodes,edges,truncated:true}
 }
 if(provider==="web-link")return {nodes:[webNode(decodeURIComponent(key))],edges:[],truncated:false};
 throw Error("Unsupported provider")
}

// Shared bounded projection of already retrieved public file content, never a network read.
export function retrievedExcerpt(n){
 if(!n||n.local||n.visibility==="session-private"||!n.external||n.provider!=="github"||n.resourceKind!=="file"||typeof n.previewText!=="string"||!n.previewText.length)return null;
 const parsed=parseExternal(n.id);
 if(parsed?.provider!=="github"||parsed.key!==n.key||!parsed.key.startsWith("file/")||parsed.key.split("/")[3]!==n.revision)return null;
 const excerpt=text(n.previewText,2048);
 return {text:excerpt,locator:providerSource(n),revision:n.revision,kind:"retrieved-text",partial:n.previewPartial!==false||excerpt.length<n.previewText.length};
}
