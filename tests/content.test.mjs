import test from "node:test";
import assert from "node:assert/strict";
import {sections,extractContent,referenceMentions,referenceKey,lexicalCandidates,CONTENT_BYTES,SECTION_LIMIT} from "../site/content.mjs";
import {localCollection} from "../site/resources.mjs";
import {makeGraph,drillMembers} from "../site/graph.mjs";
const collection="12345678-1234-4234-8234-123456789abc";
const file=(s)=>Object.assign(new Blob([s]),{name:"notes.md",lastModified:1});
test("heading sections preserve offsets and line spans; large lines split without invented newlines",()=>{
 const text="# First\none\n# Second\ntwo\n",a=sections(text);
 assert.equal(a.sections.length,2);assert.equal(a.sections[0].label,"First");assert.equal(a.sections[1].startLine,3);assert.equal(a.sections[1].endLine,4);
 for(const s of a.sections)assert.equal(text.slice(s.start,s.end),s.text);
 const long="x".repeat(9000),b=sections(long);assert.equal(b.sections.map(s=>s.text).join(""),long);assert.ok(b.sections.every(s=>s.startLine===1&&s.endLine===1&&s.text.length<=4096));
 assert.equal(sections(Array.from({length:40},(_,i)=>"# Heading "+i+"\n").join("")).truncated,true);
});
test("local extraction is bounded and source locators are literal",async()=>{
 const f=file("# Notes\nCoherence. https://doi.org/10.1234/abc\n"+"x".repeat(CONTENT_BYTES));
 const batch=localCollection([f],{collection});const a=await extractContent(f,batch.nodes[1]);
 assert.equal(a.bytes,CONTENT_BYTES);assert.ok(a.truncated);assert.ok(a.sections.length<=SECTION_LIMIT);
 assert.equal(referenceKey("10.1234/ABC"),referenceKey("https://doi.org/10.1234/abc"));
 assert.notEqual(referenceKey("https://example.org/a#one"),referenceKey("https://example.org/a#two"));
 assert.equal(referenceKey("https://user:pass@example.org/"),null);
 assert.ok(referenceMentions("https://example.org/test").length);
 assert.equal(lexicalCandidates({text:"Coherences and coherence."},[{id:"t",type:"topic",label:"coherence"}])[0].offset,15);
});
test("section nodes are searchable, idempotent and removed with collection",async()=>{
 const f=file("# Research\nQuantum coherence and https://example.org/paper."),b=localCollection([f],{collection});
 const data={records:{},current:[],sources:{ref:{id:"ref",title:"Paper",credit:"Fixture",edition:"1",url:"https://example.org/paper"}}};
 const g=makeGraph(data),before=JSON.stringify(data);g.ingestLocal(b);
 const a=await extractContent(f,b.nodes[1]),s=g.ingestSections(b.nodes[1].id,a)[0];
 assert.equal(g.ingestSections(b.nodes[1].id,a)[0].id,s.id);
 assert.equal(g.search({collection:"local",query:"quantum coherence"})[0].id,s.id);
 assert.deepEqual(drillMembers(g,{root:b.nodes[1].id,group:JSON.stringify(["local","local-contains","Contains text section"]),direction:"outgoing"}),[b.nodes[1].id,s.id]);
 assert.equal(g.contentMatches(s.id).references[0].id,"source:ref");assert.equal(g.linkContentReferences(s.id),1);assert.equal(g.linkContentReferences(s.id),1);
 assert.equal(g.neighbors(s.id).filter(v=>v.edge.type==="local-reference").length,1);assert.equal(g.nodes.get("source:ref").assessment,undefined);
 g.removeLocal(collection);assert.equal(g.nodes.size,1);assert.equal(g.edges.size,0);assert.equal(JSON.stringify(data),before);
});

test("cross-document candidates use shared terms and exact references, not same-file sections",async()=>{
 const b=localCollection([file("# First\nQuantum coherence https://doi.org/10.1234/abc"),file("# Second\nQuantum coherence 10.1234/ABC"),file("# Unrelated\nMarine ecology")],{collection});
 const g=makeGraph({records:{},current:[],sources:{}});g.ingestLocal(b);
 const ids=[];
 for(const n of b.nodes.filter(n=>n.type==="local-file"))ids.push(g.ingestSections(n.id,await extractContent(b.handles.get(n.id),n))[0].id);
 const m=g.contentMatches(ids[0]).documents;
 assert.equal(m.length,1);assert.equal(m[0].id,ids[1]);assert.ok(m[0].refs.includes("doi:10.1234/abc"));assert.ok(m[0].terms.includes("coherence"));
 assert.equal(g.neighbors(ids[0]).filter(v=>v.edge.type==="local-shared").length,0);
 g.linkSharedContent(ids[0],ids[1]);g.linkSharedContent(ids[1],ids[0]);
 assert.equal(g.neighbors(ids[0]).filter(v=>v.edge.type==="local-shared").length,1);
 assert.throws(()=>g.linkSharedContent(ids[0],ids[2]));
 g.removeLocal(collection);assert.deepEqual(g.contentMatches(ids[0]).documents,[]);assert.equal(g.edges.size,0);
});
