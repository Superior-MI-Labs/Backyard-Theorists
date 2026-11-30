import test from "node:test";
import assert from "node:assert/strict";
import {snapshotCollection,readSnapshot,connectorImportEnabled} from "../site/connector-snapshot.mjs";
import {makeGraph,drillMembers} from "../site/graph.mjs";
import {can} from "../site/capabilities.mjs";
import {normalizeResearch,saveCanvas} from "../site/research.mjs";
const id="12345678-1234-4234-8234-123456789abc";
const fixture={format:"nexus-private-metadata-v1",provider:"gmail",retrieved:"2026-11-29T00:00:00Z",partial:true,resources:[{kind:"thread",label:"Fixture subject",parent:null,description:"Thread"},{kind:"message",label:"Fixture message",parent:0,description:"From: fixture sender"}]};
test("private snapshot reuses local graph and cannot become public research references",()=>{
 const b=snapshotCollection(fixture,id),g=makeGraph({records:{},current:[],sources:{}});g.ingestLocal(b);
 const message=b.nodes[2];assert.ok(message.local);assert.equal(message.type,"local-remote");assert.equal(can(message,"discover"),false);assert.equal(can(message,"share"),false);assert.equal(can(message,"download"),false);
 assert.equal(g.search({collection:"local",query:"fixture sender"})[0].id,message.id);
 assert.deepEqual(drillMembers(g,{root:b.nodes[1].id,group:JSON.stringify(["local","local-contains",""]),direction:"outgoing"}),[b.nodes[1].id,message.id]);
 assert.throws(()=>saveCanvas(normalizeResearch({}),"Private account",{focus:message.id}),/session-only/);
 g.removeLocal(id);assert.equal(g.nodes.size,0);assert.equal(g.edges.size,0);
});
test("reject malformed and cross-scope metadata imports before graph mutation",async()=>{
 assert.throws(()=>snapshotCollection({...fixture,token:"no"},id));
 assert.throws(()=>snapshotCollection({...fixture,resources:[{...fixture.resources[0],parent:0}]},id));
 assert.throws(()=>snapshotCollection({...fixture,resources:[fixture.resources[1]]},id));
 assert.throws(()=>snapshotCollection({...fixture,provider:"drive"},id));
 assert.throws(()=>snapshotCollection({...fixture,resources:[{...fixture.resources[0],label:"a".repeat(181)}]},id));
 assert.equal(connectorImportEnabled(),false);await assert.rejects(readSnapshot(new Blob([JSON.stringify(fixture)])),/loopback/);
});
