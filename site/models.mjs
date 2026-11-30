// Local inference transport shared by reasoning and embedding adapters.
export const localModelEnabled=()=>globalThis.isSecureContext===true&&["127.0.0.1","localhost"].includes(globalThis.location?.hostname);
export function modelTag(tag){
 if(typeof tag!=="string"||!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,80}$/.test(tag)||/cloud/i.test(tag))throw Error("Enter an installed local model tag (no cloud tags)");
 return tag;
}
export async function localModelRequest(path,{body,signal,fetcher=globalThis.fetch,limit=65536}={}){
 if(!localModelEnabled())throw Error("Local inference requires a trusted loopback Nexus instance");
 if(!["/api/chat","/api/embed","/api/tags"].includes(path))throw Error("Unregistered inference endpoint");
 const response=await fetcher("http://127.0.0.1:11434"+path,{method:body===undefined?"GET":"POST",...(body===undefined?{}:{headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),credentials:"omit",redirect:"error",cache:"no-store",signal});
 if(!response.ok)throw Error("Local model HTTP "+response.status);
 const reader=response.body.getReader(),decoder=new TextDecoder();let bytes=0,text="";
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>limit){await reader.cancel();throw Error("Model response exceeds limit")}text+=decoder.decode(value,{stream:true})}text+=decoder.decode()}finally{reader.releaseLock()}
 return JSON.parse(text);
}
export function localEmbeddingModel(tag,{fetcher=globalThis.fetch}={}){
 const model=modelTag(tag),request=(path,body,signal)=>localModelRequest(path,{body,signal,fetcher,limit:2*1024*1024});
 return {label:"Ollama · "+model,
 async identity(signal){const v=await request("/api/tags",undefined,signal),name=model.includes(":")?model:model+":latest",entry=Array.isArray(v.models)?v.models.find(x=>x?.name===model)||v.models.find(x=>x?.name===name):null;
  if(!entry||typeof entry.digest!=="string"||!/^(?:sha256:)?[a-f0-9]{64}$/i.test(entry.digest))throw Error("Installed model digest unavailable");return model+":"+entry.digest;
 },
 async embed(input,signal){if(!Array.isArray(input)||!input.length||input.length>8||input.some(s=>typeof s!=="string"||s.length>2000))throw Error("Embedding input exceeds limit");
  const v=await request("/api/embed",{model,input,truncate:false},signal);return v.embeddings;
 }};
}
