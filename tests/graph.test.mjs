import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {makeGraph,layout,workId,topicId,assetId,LIMIT} from "../site/graph.mjs";
const data=JSON.parse(readFileSync(new URL("../dist/catalog.json",import.meta.url),"utf8"));
const g=makeGraph(data);
test("projection preserves canonical records and stable public endpoint identities",()=>{
 const before=JSON.stringify(data);makeGraph(data);assert.equal(JSON.stringify(data),before);
 for(const r of Object.values(data.records)){
  assert.equal(g.nodes.get(r.id).record,r);assert.ok(g.nodes.has(workId(r.work_id)));
  for(const n of [...r.concepts,...r.claims])assert.ok(g.nodes.has(r.id+"#"+n.id));
  for(const a of r.assets)assert.equal(g.nodes.get(assetId(r.id,a.file)).item,a);
 }
 for(const e of g.edges.values()){assert.ok(g.nodes.has(e.from));assert.ok(g.nodes.has(e.to));assert.ok(g.adj.get(e.from).includes(e));assert.ok(g.adj.get(e.to).includes(e))}
});
test("URRT six-stage lineage and all original attachments remain accessible",()=>{
 const versions=g.versions("urrt");assert.equal(versions.length,6);assert.equal(versions[0].id,"urrt-archive-06");
 assert.equal(versions.at(-1).id,"urrt-archive-01");assert.ok(versions.reduce((n,r)=>n+r.assets.length,0)>=26);
 assert.equal(g.inScope("urrt-archive-01",false),false);assert.equal(g.inScope("urrt-archive-06",false),true);
 assert.ok(g.nodes.has(assetId("urrt-archive-06","research-note-01.pdf")));
});
test("shared keys create memberships rather than speculative pairwise links",()=>{
 const key=topicId("physics:coherence"),definitions=g.neighbors(key,{historical:true});
 assert.ok(definitions.length>=7);assert.equal(definitions.length,new Set(definitions.map(v=>v.node.id)).size);
 assert.ok(definitions.every(v=>v.edge.origin==="discovered"&&v.edge.type==="membership"&&v.node.type==="concept"));
 assert.ok(g.neighbors(key,{historical:false}).every(v=>g.current.has(v.node.version)));
 assert.ok(g.neighbors(key,{origin:"explicit"}).length===0);
 const explicit=[...g.edges.values()].filter(e=>e.origin==="explicit");
 assert.equal(explicit.length,Object.values(data.records).reduce((n,r)=>n+r.relations.length,0));
 assert.ok(explicit.every(e=>e.status&&e.source&&e.attribution));
});
test("query, isolation, historical scope, paths and bounded layout",()=>{
 const matches=g.search({query:"coherence",type:"concept",historical:true});
 assert.ok(matches.length>2);assert.ok(matches.every(n=>n.type==="concept"));
 assert.ok(g.search({type:"version",historical:false}).every(n=>g.current.has(n.id)));
 assert.equal(g.search({query:"zzzz-no-such-topic"}).length,0);
 const p=g.path("urrt-archive-02#coherence","urrt-archive-05#optical-coherence");
 assert.ok(p.includes(topicId("physics:coherence")));
 assert.equal(g.path("urrt-archive-02#coherence","urrt-archive-05#optical-coherence",{historical:false}),null);
 const ids=g.neighborhood([workId("urrt")],{depth:3,limit:8});
 assert.ok(ids.length<=8);assert.ok(ids.includes(workId("urrt")));
 const pos=layout(ids,workId("urrt"));assert.deepEqual(pos.get(workId("urrt")),{x:0,y:0});
 assert.equal(pos.size,ids.length);assert.equal(layout([],null).size,0);
 const keys=[...pos.values()].map(v=>v.x+","+v.y);assert.equal(new Set(keys).size,keys.length);
 assert.ok(g.induced(ids).every(e=>ids.includes(e.from)&&ids.includes(e.to)));
 assert.ok(LIMIT>=8);
});
test("new work dynamically joins shared key without modifying prior records",()=>{
 const id="fixture-new",copy=structuredClone(data);
 copy.records[id]={id,work_id:id,version:"1",supersedes:null,title:"Fixture",authors:[{id:"fixture",name:"Fixture"}],category:"Science",summary:"Test fixture",published:"2026-11-29",license:"All rights reserved",concepts:[{id:"c",key:"physics:coherence",term:"Coherence",definition:"Different definition",source:"Fixture"}],claims:[],relations:[],assets:[]};
 copy.current.push(id);const updated=makeGraph(copy),key=topicId("physics:coherence");
 assert.equal(updated.neighbors(key).length,g.neighbors(key).length+1);
 assert.ok(updated.neighbors(key).some(v=>v.node.id===id+"#c"));
 assert.deepEqual(copy.records["urrt-archive-02"],data.records["urrt-archive-02"]);
});
