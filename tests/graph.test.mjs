import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {makeGraph,layout,groupedLayout,relationGroup,drillMembers,branchView,previewLayout,workId,topicId,assetId,LIMIT,directionalNode,revealPoint} from "../site/graph.mjs";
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

test("preview is transient, direct, bounded, and preserves committed coordinates",()=>{
 const focus=workId("urrt"),preview="urrt-archive-02",roots=[focus,preview,"urrt-archive-06"];
 const baseline=branchView(g,{roots,focus}),v=branchView(g,{roots,focus,preview});
 assert.deepEqual(v.committed,baseline.committed);
 assert.ok(v.added.length>0);assert.ok(v.added.every(id=>g.neighbors(preview).some(x=>x.node.id===id)));
 const p=layout(baseline.committed,focus),q=previewLayout(v.committed,v.visible,focus,preview);
 for(const id of baseline.committed)assert.deepEqual(q.get(id),p.get(id));
 assert.equal(new Set([...q.values()].map(x=>x.x+","+x.y)).size,q.size);
 assert.ok(branchView(g,{roots,focus,preview,limit:4}).visible.length<=4);
 const isolated=branchView(g,{roots,focus,preview,allowed:new Set(roots)});
 assert.ok(isolated.visible.every(id=>roots.includes(id)));
});
test("collapse retains shared neighbors, roots and pins",()=>{
 const a="urrt-archive-02",b="urrt-archive-05",pin="urrt-archive-02#phase",roots=[a,b];
 const full=branchView(g,{roots,focus:a,expanded:[a,b],pins:[pin]});
 const collapsed=branchView(g,{roots,focus:a,expanded:[b],pins:[pin]});
 assert.ok(full.visible.includes("urrt-archive-02#amplitude"));
 assert.ok(!collapsed.visible.includes("urrt-archive-02#amplitude"));
 assert.ok(collapsed.visible.includes(pin));assert.ok(collapsed.visible.includes(a));assert.ok(collapsed.visible.includes(workId("urrt")));
 assert.ok(branchView(g,{roots,focus:a,expanded:[a,b],historical:false}).visible.every(id=>g.inScope(id,false)));
});

test("chained previews retain previously revealed positions and pathway",()=>{
 const focus=workId("urrt"),first="urrt-archive-02",second="urrt-archive-02#coherence",third=topicId("physics:coherence"),roots=[focus,first];
 const a=branchView(g,{roots,focus,preview:first}),pa=previewLayout(a.committed,a.visible,focus,first);
 assert.ok(a.visible.includes(second));
 const b=branchView(g,{roots,focus,preview:second,trail:[first]}),pb=previewLayout(b.committed,b.visible,focus,second,[...pa],g);
 assert.ok(b.visible.includes(first)&&b.visible.includes(third));
 for(const id of a.visible.filter(id=>b.visible.includes(id)))assert.deepEqual(pb.get(id),pa.get(id));
 const c=branchView(g,{roots,focus,preview:third,trail:[first,second]}),pc=previewLayout(c.committed,c.visible,focus,third,[...pb],g);
 assert.ok(c.visible.includes("urrt-archive-05#optical-coherence"));
 for(const id of b.visible.filter(id=>c.visible.includes(id)))assert.deepEqual(pc.get(id),pb.get(id));
 const committed=branchView(g,{roots,focus:third,expanded:[first,second,third]});
 const pd=previewLayout(committed.committed,committed.visible,third,null,[...pc],g);
 assert.deepEqual(pd.get(third),pc.get(third));assert.ok(committed.visible.includes(second));
});

test("foundation and provenance share the canonical graph; no truth propagation",()=>{
 const id="foundation-particle-masses-2022#mass-ratio-value",n=g.nodes.get(id);
 assert.equal(n.collection,"foundation");assert.equal(n.assessment.assessment,"reference-value");
 const source=g.neighbors(id).find(v=>v.edge.type==="citation");assert.equal(source.node.type,"source");assert.ok(source.edge.source);
 assert.ok(g.neighbors(source.node.id).some(v=>v.node.id===id));
 const constraint=g.neighbors(id).find(v=>v.edge.type==="constrains");assert.equal(constraint.node.id,"urrt-archive-06#conjugation-no-go");assert.equal(constraint.edge.status,"proposed");assert.equal(constraint.node.assessment,undefined);
 assert.ok(g.search({type:"work",collection:"foundation"}).some(v=>v.id===workId("foundation-particle-masses")));
});

test("private proposal overlay resolves missing endpoints and is separate from evidence",()=>{
 const isolated=makeGraph(data),before=JSON.stringify(data),from=workId("urrt"),to="external:wikidata:Q1";
 const p={id:"proposal-fixture",from,to,predicate:"Potential support",reason:"Unreviewed research",created:"2026-11-29T00:00:00Z"};
 isolated.setPrivateRelations([p]);assert.equal([...isolated.edges.values()].filter(e=>e.origin==="private").length,0);
 isolated.ingest({nodes:[{id:to,type:"external",label:"Fixture",provider:"wikidata",key:"Q1",external:true,collection:"external"}],edges:[]});
 const e=isolated.neighbors(from,{origin:"private"}).find(x=>x.node.id===to).edge;
 assert.equal(e.status,"unreviewed proposal");assert.equal(isolated.nodes.get(to).assessment,undefined);
 isolated.setPrivateRelations([{...p,reason:"Changed"}]);assert.equal(isolated.edges.get(e.id).source,"Changed");
 isolated.setPrivateRelations([]);assert.equal(isolated.edges.has(e.id),false);assert.equal(JSON.stringify(data),before);
 const ids=[from,"urrt-archive-02",to],positions=groupedLayout(ids,isolated);
 assert.equal(positions.size,ids.length);assert.equal(new Set([...positions.values()].map(v=>v.x+","+v.y)).size,ids.length);
});

test("drilldown projects a bounded typed neighborhood without changing the catalog",()=>{
 const before=JSON.stringify(data),root=workId("urrt"),links=g.neighbors(root);
 const scope={root,group:relationGroup(links.find(x=>x.edge.type==="contains").edge)};
 const ids=drillMembers(g,scope);
 assert.ok(ids.includes(root));assert.equal(ids.length,7);
 assert.ok(ids.slice(1).every(id=>g.nodes.get(id).type==="version"));
 assert.equal(drillMembers(g,scope,{historical:false}).length,2);
 assert.equal(drillMembers(g,scope,{limit:2}).length,2);
 assert.deepEqual(drillMembers(g,{root:"not-found",group:null}),[]);
 assert.equal(JSON.stringify(data),before);
});

test("spatial keyboard targets use direction, distance and deterministic ties",()=>{
 const p=new Map([["o",{x:0,y:0}],["right",{x:10,y:0}],["far",{x:100,y:1}],["left",{x:-10,y:0}],["above",{x:0,y:-4}],["below",{x:0,y:4}],["same",{x:0,y:0}]]);
 assert.equal(directionalNode(p,"o","ArrowRight"),"right");assert.equal(directionalNode(p,"o","ArrowLeft"),"left");assert.equal(directionalNode(p,"o","ArrowUp"),"above");assert.equal(directionalNode(p,"o","ArrowDown"),"below");assert.equal(directionalNode(p,"far","ArrowRight"),null);assert.equal(directionalNode(p,"missing","ArrowLeft"),null);
 p.set("a-right",{x:10,y:0});assert.equal(directionalNode(p,"o","ArrowRight"),"a-right");
 assert.deepEqual(revealPoint([0,0,500,400],{x:200,y:200}),[0,0,500,400]);assert.deepEqual(revealPoint([0,0,500,400],{x:600,y:-20}),[165,-90,500,400]);
});
