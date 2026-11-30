import {connectorImportEnabled,snapshotCollection} from "./connector-snapshot.mjs";
export async function accountAction(secret,action,limit,{signal,fetcher=globalThis.fetch}={}){
 if(!connectorImportEnabled())throw Error("Account refresh requires the local companion");
 if(typeof secret!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(secret))throw Error("Enter the terminal pairing code");
 if(!["refresh","disconnect"].includes(action))throw Error("Unregistered account action");
 const response=await fetcher("/api/nexus/account",{method:"POST",headers:{"Content-Type":"application/json","X-Nexus-Request":"1","X-Nexus-Pairing":secret},credentials:"omit",redirect:"error",cache:"no-store",signal,body:JSON.stringify(action==="refresh"?{action,limit}:{action})});
 if(!response.ok)throw Error("Local account operation unavailable ("+response.status+")");
 const reader=response.body.getReader(),decoder=new TextDecoder();let total=0,text="";
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>256*1024){await reader.cancel();throw Error("Account response exceeds limit")}text+=decoder.decode(value,{stream:true})}text+=decoder.decode()}finally{reader.releaseLock()}
 if(signal?.aborted)throw Error("Account operation cancelled");
 const data=JSON.parse(text);
 if(action==="disconnect"){if(data.disconnected!==true)throw Error("Disconnect not confirmed");return null}
 const batch=snapshotCollection(data);batch.live=true;return batch;
}
