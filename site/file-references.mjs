// Private reference store. No persistent filesystem handles on shared GitHub Pages origins.
export const MAX_REMEMBERED=20,MAX_FINGERPRINT_BYTES=16*1024*1024;
const DB="nexus-private-file-references-v1",STORE="references",UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
// Dedicated-origin deployment must explicitly configure its own hostname. Localhost is for development only.
const DEDICATED_HOSTS=new Set(["localhost","127.0.0.1"]);
export const supportsHandles=()=>typeof globalThis.showOpenFilePicker==="function"&&globalThis.isSecureContext===true&&DEDICATED_HOSTS.has(globalThis.location?.hostname);
export async function fingerprint(file){
 if(!file||!Number.isSafeInteger(file.size)||file.size<0||file.size>MAX_FINGERPRINT_BYTES)throw Error("Remembered references support files up to 16 MiB");
 const hash=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
}
const valid=v=>v&&typeof v.id==="string"&&UUID.test(v.id)&&typeof v.digest==="string"&&/^[a-f0-9]{64}$/.test(v.digest)&&Number.isSafeInteger(v.size)&&v.size>=0&&v.size<=MAX_FINGERPRINT_BYTES;
function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:"id"});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Reference storage is blocked"))})}
async function transaction(mode,fn){
 const db=await open();try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,mode);let value;const store=tx.objectStore(STORE);
  tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error||Error("Reference storage failed"));tx.onabort=()=>reject(tx.error||Error("Reference transaction aborted"));
  try{fn(store,v=>{value=v})}catch(e){tx.abort();reject(e)}
 })}finally{db.close()}
}
export async function listReferences(){const values=await transaction("readonly",(s,done)=>{const r=s.getAll();r.onsuccess=()=>done(r.result)});return (values||[]).filter(valid).map(v=>({id:v.id,digest:v.digest,size:v.size,...(supportsHandles()&&v.handle?.kind==="file"?{handle:v.handle}:{})}))}
export async function rememberFile(file,handle=null){
 const digest=await fingerprint(file),id=crypto.randomUUID(),record={id,digest,size:file.size,...(supportsHandles()&&handle?.kind==="file"?{handle}:{})};
 return transaction("readwrite",(s,done)=>{const r=s.getAll();r.onsuccess=()=>{
  const existing=r.result.find(v=>valid(v)&&v.digest===digest&&v.size===file.size);
  if(existing){if(record.handle)s.put({...record,id:existing.id});done({...record,id:existing.id});return}
  if(r.result.length>=MAX_REMEMBERED){done(null);return}s.add(record);done(record)
 }}).then(v=>{if(!v)throw Error("Remembered reference limit reached; forget one first");return v});
}
export async function verifyReference(record,file){if(!valid(record)||file.size!==record.size||await fingerprint(file)!==record.digest)throw Error("Selected file does not match the saved version. Remember the changed file as a new reference.");return file}
export async function reopenHandle(record){
 if(!supportsHandles()||record.handle?.kind!=="file")throw Error("Stored handle access is unavailable on this origin");
 const h=record.handle,opts={mode:"read"};
 if(await h.queryPermission(opts)!=="granted"&&await h.requestPermission(opts)!=="granted")throw Error("Read access was not granted");
 return verifyReference(record,await h.getFile())
}
export async function forgetReference(id){if(!UUID.test(id))throw Error("Invalid reference ID");await transaction("readwrite",(s,done)=>{s.delete(id);done(true)})}
