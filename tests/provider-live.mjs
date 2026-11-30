// Optional live-service compatibility check. Uses public, fixed test terms only.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
const origin="http://127.0.0.1:8766/";
const server=spawn("python3",["-m","http.server","8766","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage();await page.goto(origin);
 const result=await page.evaluate(async()=>{
  const {searchProvider,expandProvider}=await import("./providers.mjs");
  const queries=[["wikidata","electron"],["wikipedia","electron"],["dnd5e","fireball"],["crossref","quantum coherence"],["wikibooks","linear algebra"],["wikivoyage","Amsterdam"],["tvmaze","Star Trek"],["gbif","Panthera leo"],["europepmc","quantum coherence"],["openlibrary","The Hobbit"],["github","https://github.com/octocat/Hello-World"]];
  return Promise.all(queries.map(async ([provider,query])=>{
   try{
    const hits=await searchProvider(provider,query);
    if(!hits.length)throw Error("No search results");
    const chosen=hits.find(x=>x.label.toLowerCase()===query)||hits[0];
    const expanded=await expandProvider(chosen.id);
    return {provider,ok:true,identity:chosen.id,label:chosen.label,results:hits.length,nodes:expanded.nodes.length,edges:expanded.edges.length,partial:!!expanded.truncated,reason:expanded.nodes.find(n=>n.id===expanded.root)?.partialReason||null};
   }catch(e){return {provider,ok:false,error:String(e)}}
  }));
 });
 console.log("LIVE_PROVIDER_RESULTS "+JSON.stringify(result));
 if(result.some(x=>!x.ok))process.exitCode=1;
}finally{await browser?.close();server.kill()}
