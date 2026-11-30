import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readDerived,derivedKind} from "../site/derived-content.mjs";
import {makeGraph} from "../site/graph.mjs";
import {localCollection} from "../site/resources.mjs";
const id="12345678-1234-4234-8234-123456789abc";
function fixture(name,body,kind,data){
 const file=Object.assign(new Blob([body]),{name,lastModified:1}),b=localCollection([file],{collection:id}),g=makeGraph({records:{},current:[],sources:{}});g.ingestLocal(b);
 const node=b.nodes[1],p={format:"nexus-derived-content-v1",kind,engine:kind==="ocr"?"tesseract":"whisper.cpp",source:{sha256:createHash("sha256").update(body).digest("hex"),bytes:file.size},partial:true,data};
 return {file,g,node,p,pack:v=>new Blob([JSON.stringify(v)])}
}
test("source-bound OCR enters existing index with unreviewed page provenance",async()=>{
 const {file,g,node,p,pack}=fixture("scan.pdf","%PDF-fixture","ocr",[{page:1,text:"Quantum coherence fixture"},{page:2,text:"Second page"}]);
 const result=await readDerived(file,pack(p),node);assert.equal(result.sections.length,2);
 const sections=g.ingestSections(node.id,result);assert.equal(sections[0].derivedEngine,"tesseract");assert.match(sections[0].source,/Unreviewed OCR page 1/);
 assert.equal(g.graphSections(node.id).length,2);assert.equal(g.search({collection:"local",query:"Quantum coherence"}).some(n=>n.id===sections[0].id),true);
 assert.equal(g.ingestSections(node.id,result).length,2);
 assert.equal(g.nodes.get(node.id).derivedEngine,"tesseract");
 await assert.rejects(readDerived(file,pack({...p,source:{...p.source,sha256:"a".repeat(64)}}),node),/hash/);
 await assert.rejects(readDerived(file,pack({...p,data:[{page:2,text:"bad"}]}),node),/page records/);
 g.removeLocal(id);assert.equal(g.nodes.size,0);
});
test("speech package uses timestamped sections; unsupported source rejected",async()=>{
 const {file,g,node,p,pack}=fixture("sound.wav","fixture-audio","speech","1\n00:00:01,000 --> 00:00:02,000\nSpeech fixture\n");
 const result=await readDerived(file,pack(p),node);const [s]=g.ingestSections(node.id,result);
 assert.match(s.source,/Unreviewed speech transcript.*00:00:01,000/);
 assert.equal(s.derivedEngine,"whisper.cpp");assert.equal(result.truncated,true);
 assert.equal(derivedKind({...node,format:"Text"}),null);
 await assert.rejects(readDerived(file,pack({...p,engine:"unknown"}),node),/Invalid/);
 await assert.rejects(readDerived(file,pack({...p,kind:"ocr"}),node),/Invalid/);
});
