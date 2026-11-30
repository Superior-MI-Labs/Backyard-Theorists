import test from "node:test";
import assert from "node:assert/strict";
import {normalizeResearch,canvasState,saveCanvas,addCitation,decodeResearch,citationText,missingExternal,safeSourceUrl,putRelation,privateRelation,addFinding,findingRecord} from "../site/research.mjs";
test("v1 notebook migrates without losing notes or pins",()=>{
 const v=decodeResearch(JSON.stringify({format:"backyard-research-v1",pins:["work:urrt"],notes:"Existing notes"}));
 assert.deepEqual(v.pins,["work:urrt"]);assert.equal(v.notes,"Existing notes");assert.deepEqual(v.citations,[]);assert.deepEqual(v.canvases,[]);
});
test("named canvas persists positions, camera and identities, not provider payloads",()=>{
 const id="external:wikidata:Q1",state={visible:["work:urrt",id],focus:id,selected:id,expanded:[id],positions:[[id,{x:10,y:15}]],camera:[0,0,500,400],query:"coherence",collection:"external",remoteData:{secret:"not retained"}};
 const local=saveCanvas(normalizeResearch({}),"Investigation",state,"2026-11-29T00:00:00Z");
 const restored=decodeResearch(JSON.stringify({format:"nexus-research-v2",...local}));
 assert.deepEqual(restored.canvases[0].state.positions,state.positions);assert.deepEqual(restored.canvases[0].state.camera,state.camera);assert.equal(restored.canvases[0].state.focus,id);
 assert.ok(!JSON.stringify(restored).includes("not retained"));assert.deepEqual(missingExternal(restored.canvases[0].state,k=>k==="work:urrt"),[id]);assert.deepEqual(missingExternal(restored.canvases[0].state,()=>true),[]);
 assert.equal(saveCanvas(local,"Investigation",{visible:[]}).canvases.length,1);
});
test("citation deduplication retains edition and locator distinctions, rejects unsafe import",()=>{
 const c={id:"external:crossref:10.1234/fixture",title:"Paper",url:"https://doi.org/10.1234/fixture",credit:"Researcher",revision:"1",locator:"p. 2",retrieved:"2026-11-29T00:00:00Z"};
 let local=addCitation(normalizeResearch({}),c);local=addCitation(local,c);assert.equal(local.citations.length,1);
 local=addCitation(local,{...c,revision:"2"});assert.equal(local.citations.length,2);assert.ok(citationText(local.citations[0]).includes("Revision/edition: 2"));
 assert.throws(()=>addCitation(local,{...c,url:"javascript:alert(1)"}));assert.equal(safeSourceUrl("https://user:pass@example.org/"),"");
 assert.throws(()=>decodeResearch('{"format":"unexpected","notes":"x","pins":[]}'));
 assert.equal(canvasState({camera:[0,0,-1,10],positions:[["work:x",{x:1e10,y:0}]],visible:["external:wikidata:bad"]}).camera,null);
 assert.deepEqual(canvasState({positions:[["work:x",{x:1e10,y:0}]]}).positions,[]);
});

test("private relationships migrate, validate, edit and export without promotion",()=>{
 const proposal={id:"proposal-fixture",from:"work:urrt",to:"external:wikidata:Q1",predicate:"Possible analogy",reason:"My private comparison",created:"2026-11-29T00:00:00Z"};
 let local=putRelation(normalizeResearch({}),proposal);assert.equal(local.relations.length,1);
 local=putRelation(local,{...proposal,reason:"Revised reasoning"});assert.equal(local.relations.length,1);assert.equal(local.relations[0].reason,"Revised reasoning");
 assert.deepEqual(decodeResearch(JSON.stringify({format:"nexus-research-v3",...local})).relations,local.relations);
 assert.equal(privateRelation({...proposal,to:proposal.from}),null);assert.equal(privateRelation({...proposal,predicate:"Proven fact"}),null);
 assert.throws(()=>putRelation(local,{...proposal,reason:" "}));
});

test("drilldown snapshots survive saved canvas export without recursive state",()=>{
 const frame={label:"Parent",state:{visible:["work:urrt"],positions:[["work:urrt",{x:5,y:8}]],camera:[0,0,500,400],drillStack:[{label:"nested",state:{}}]}};
 const s=canvasState({scope:{root:"external:wikidata:Q1",group:null},drillStack:[frame]});
 assert.equal(s.scope.root,"external:wikidata:Q1");assert.deepEqual(s.drillStack[0].state.positions,frame.state.positions);assert.equal(s.drillStack[0].state.drillStack.length,0);
 assert.deepEqual(missingExternal(s,()=>false),["external:wikidata:Q1"]);
 assert.equal(canvasState({drillStack:Array(20).fill(frame)}).drillStack.length,8);
});

test("structured findings preserve inspected locators and legacy notebook content",()=>{
 const f={id:"finding-fixture",goal:"Public question",finding:"Review the version.",model:"Fixture",created:"2026-11-29T00:00:00Z",sources:[{id:"urrt-archive-01",label:"Early version",revision:"urrt-archive-01",locator:"p. 1"}],status:"proven"};
 const original=normalizeResearch({notes:"Existing notes",pins:["work:urrt"]}),next=addFinding(original,f);
 assert.equal(next.findings[0].status,"unreviewed");assert.equal(next.notes,original.notes);assert.deepEqual(next.pins,original.pins);
 assert.deepEqual(decodeResearch(JSON.stringify({format:"nexus-research-v4",...next})),next);
 assert.deepEqual(decodeResearch(JSON.stringify({format:"nexus-research-v3",notes:"Old notes",pins:[]})).findings,[]);
 assert.equal(findingRecord({...f,sources:[{id:"local:12345678-1234-4234-8234-123456789abc:1"}]}),null);
 assert.throws(()=>addFinding(original,{...f,sources:[]}));
 let full=original;for(let i=0;i<20;i++)full=addFinding(full,{...f,id:"finding-"+i});
 assert.throws(()=>addFinding(full,f),/limit/);assert.equal(addFinding(full,{...f,id:"finding-0"}).findings.length,20);
});
