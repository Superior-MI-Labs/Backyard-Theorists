import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {makeGraph} from "../site/graph.mjs";
import {localCollection} from "../site/resources.mjs";
import {createCommands,commandTools} from "../site/commands.mjs";
import {investigate,deterministicModel,ollamaEnabled,ollamaModel} from "../site/investigation.mjs";
const data=JSON.parse(readFileSync(new URL("../dist/catalog.json",import.meta.url),"utf8"));
const privateId="12345678-1234-4234-8234-123456789abc";
function fixture(){
 const g=makeGraph(data),b=localCollection([Object.assign(new Blob(["PRIVATE_BODY"]),{name:"PRIVATE_FILENAME.txt",lastModified:1})],{collection:privateId});
 g.ingestLocal(b);g.setPrivateRelations([{id:"proposal-test",from:"urrt-archive-01",to:"urrt-archive-02",predicate:"Research question",reason:"PRIVATE_REASON",created:"2026-11-29T00:00:00Z"}]);return {g,b}
}
test("command registry returns public projections and rejects unknown/private operations",()=>{
 const {g,b}=fixture(),c=createCommands(g);
 assert.equal(commandTools().length,4);
 assert.equal(c.execute("nexus_search",{query:"PRIVATE_FILENAME"}).items.length,0);
 assert.throws(()=>c.execute("nexus_inspect",{id:b.nodes[1].id}),/public investigation scope/);
 assert.throws(()=>c.execute("nexus_connections",{id:b.nodes[0].id}));
 assert.throws(()=>c.execute("nexus_compare",{left:"urrt-archive-01",right:b.nodes[1].id}));
 assert.throws(()=>c.execute("nexus_search",{query:"coherence",includePrivate:true}));
 assert.throws(()=>c.execute("nexus_delete",{id:"urrt-archive-01"}));
 const result=c.execute("nexus_compare",{left:"urrt-archive-01",right:"urrt-archive-02"});
 assert.equal(result.left.id,"urrt-archive-01");
 assert.ok(!JSON.stringify(result).includes("PRIVATE_REASON"));
 const mass=c.execute("nexus_inspect",{id:"foundation-particle-masses-2022#mass-ratio-value"});
 assert.equal(mass.node.assessment.assessment,"reference-value");assert.ok(mass.citations.length);
});
test("deterministic exploration returns inspected sources without mutating graph",async()=>{
 const {g}=fixture(),before=JSON.stringify([...g.edges]),events=[];
 const r=await investigate({graph:g,model:deterministicModel(),goal:"coherence",onEvent:e=>events.push(e)});
 assert.match(r.status,/Complete/);assert.ok(r.citations.length);assert.equal(r.trace.length,events.length);
 assert.ok(r.citations.every(id=>r.trace.some(e=>e.name==="nexus_inspect"&&e.args.id===id)));
 assert.ok(!JSON.stringify(r).includes("PRIVATE_REASON"));assert.equal(JSON.stringify([...g.edges]),before);
});
test("malformed tools, fabricated evidence, budget and cancellation stop the session",async()=>{
 const {g,b}=fixture();
 const run=next=>investigate({graph:g,model:{label:"Fixture",next},goal:"public question"});
 let r=await run(async()=>({name:"nexus_finish",args:{finding:"Fabricated claim",citations:["urrt-archive-01"]}}));assert.match(r.status,/Stopped/);
 r=await run(async()=>({name:"nexus_inspect",args:{id:b.root}}));assert.match(r.status,/Stopped/);assert.equal(r.trace.length,0);
 r=await run(async()=>({name:"nexus_search",args:{query:"coherence"}}));assert.equal(r.status,"Step budget reached");assert.equal(r.trace.length,12);
 const controller=new AbortController();const pending=investigate({graph:g,goal:"public",signal:controller.signal,model:{label:"Stalled fixture",next:()=>new Promise(()=>{})}});controller.abort();r=await pending;assert.match(r.status,/Cancelled/);
 assert.equal(ollamaEnabled(),false);assert.throws(()=>ollamaModel("fixture"),/loopback/);
});
