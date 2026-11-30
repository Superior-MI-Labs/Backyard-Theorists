import test from "node:test";
import assert from "node:assert/strict";
import {createSemanticIndex,semanticText} from "../site/semantic.mjs";
const item=(id,label,description="")=>({id,type:"concept",label,description});
function fixture(){
 const graph={nodes:new Map([["a",item("a","Alpha","Physics")],["b",item("b","Beta","Biology")],["local:12345678-1234-4234-8234-123456789abc:1",{...item("local:12345678-1234-4234-8234-123456789abc:1","PRIVATE TEXT"),local:true}]])};
 const seen=[];let revision="r1";
 const model={identity:async()=>revision,embed:async input=>{seen.push(...input);return input.map(s=>s.includes("Biology")?[0,1]:[1,0])}};
 return {graph,seen,model,setRevision:v=>revision=v};
}
test("incremental semantic indexing excludes private data, prunes changes and ranks candidates",async()=>{
 const {graph,seen,model,setRevision}=fixture(),index=createSemanticIndex(graph);
 assert.equal(semanticText(graph.nodes.get("local:12345678-1234-4234-8234-123456789abc:1")),"");
 assert.equal((await index.update(model)).added,2);assert.equal(seen.length,2);
 assert.equal((await index.update(model)).added,0);assert.equal(seen.length,2);
 const hits=await index.search(model,"Physics");assert.deepEqual(hits.map(x=>x.id),["a","b"]);assert.equal(hits[0].similarity,1);
 graph.nodes.get("b").description="Changed Biology";assert.equal(index.status().indexed,1);
 assert.equal((await index.update(model)).added,1);
 graph.nodes.delete("a");assert.equal(index.status().indexed,1);assert.ok(seen.every(s=>!s.includes("PRIVATE")));
 setRevision("r2");await assert.rejects(index.search(model,"Physics"),/model changed/);assert.equal(index.status().indexed,0);
 assert.equal((await index.update(model)).added,1);
});
test("index rejects invalid embeddings and refuses to commit on cancellation or model swap",async()=>{
 const {graph,model,setRevision}=fixture(),index=createSemanticIndex(graph);
 await assert.rejects(index.update({...model,embed:async input=>input.map(()=>[0,0])}),/norm/);
 assert.equal(index.status().indexed,0);
 await assert.rejects(index.update({...model,embed:async input=>{setRevision("r2");return input.map(()=>[1,0])}}),/model changed/);
 assert.equal(index.status().indexed,0);
 const controller=new AbortController();
 await assert.rejects(index.update({...model,embed:async input=>{controller.abort();return input.map(()=>[1,0])}},{signal:controller.signal}),/cancelled/);
 assert.equal(index.status().indexed,0);
});
test("per-update and total bounds are explicit",async()=>{
 const graph={nodes:new Map(Array.from({length:520},(_,i)=>["n"+i,item("n"+i,"Concept "+i)]))};
 const index=createSemanticIndex(graph),model={identity:async()=>"r1",embed:async input=>input.map(()=>[1,0])};
 assert.equal((await index.update(model)).added,64);
 assert.equal(index.status().eligible,512);assert.equal(index.status().total,520);
 for(let i=0;i<7;i++)await index.update(model);
 assert.equal(index.status().indexed,512);assert.equal((await index.update(model)).added,0);
});

test("retrieved text updates the existing semantic representation without widening private scope",async()=>{
 const {graph,model,seen}=fixture(),rev="a".repeat(40),key="file/fixture/repository/"+rev+"/notes.md",id="external:github:"+key;
 const n={id,key,type:"external",provider:"github",external:true,resourceKind:"file",revision:rev,label:"Notes",description:"Fixture"};graph.nodes.set(id,n);
 const index=createSemanticIndex(graph);await index.update(model);n.previewText="New source content";n.previewPartial=false;
 assert.equal(index.status().indexed,2);assert.equal((await index.update(model)).added,1);assert.ok(seen.at(-1).includes("New source content"));
 n.visibility="session-private";assert.equal(semanticText(n),"");assert.equal(index.status().indexed,2);
});
