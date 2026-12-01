import test from "node:test";
import assert from "node:assert/strict";
import {localCollection,fileFormat,previewBlob,hasLocalState,isLocalId,resourceViewer,publishedFormat,thumbnailEligible,thumbnailTargets,selectedTextCollection} from "../site/resources.mjs";
import {makeGraph,drillMembers,relationGroup} from "../site/graph.mjs";
import {normalizeResearch,saveCanvas,putRelation} from "../site/research.mjs";
import {CONTENT_BYTES,extractContent} from "../site/content.mjs";
import {createCommands,privateScope} from "../site/commands.mjs";
const collection="12345678-1234-4234-8234-123456789abc";
const file=(name,path="",content="test")=>Object.assign(new Blob([content],{type:"text/html"}),{name,webkitRelativePath:path,lastModified:100});
test("local resources have opaque IDs, private visibility and directed containment",()=>{
 const a=file("secret.txt","root/sub/secret.txt"),b=file("table.csv","root/table.csv");
 const batch=localCollection([a,b],{directory:true,collection});
 assert.equal(batch.handles.size,2);assert.equal(batch.nodes.length,5);
 assert.ok(batch.nodes.every(n=>isLocalId(n.id)&&n.visibility==="session-private"&&!n.id.includes("secret")));
 const g=makeGraph({records:{},current:[],sources:{}});g.ingestLocal(batch);
 const sub=batch.nodes.find(n=>n.label==="sub"),secret=batch.nodes.find(n=>n.label==="secret.txt");
 const edge=batch.edges.find(e=>e.from===sub.id);
 assert.deepEqual(drillMembers(g,{root:sub.id,group:relationGroup(edge),direction:"outgoing"}),[sub.id,secret.id]);
 assert.equal(g.search({collection:"local",query:"secret"}).length,1);
 assert.equal(g.path(batch.root,secret.id).length,4);
 g.removeLocal(collection);assert.equal(g.nodes.size,0);assert.equal(g.edges.size,0);assert.equal(g.search({query:"secret"}).length,0);
});
test("safe previews, duplicate names, and traversal are bounded",()=>{
 assert.equal(fileFormat("x.svg").mime,"text/plain");assert.equal(fileFormat("x.html").mime,"text/plain");
 assert.equal(fileFormat("x.mp4").format,"Video");assert.equal(fileFormat("x.docx").mime,null);assert.equal(fileFormat("x.constructor").format,"File");
 const a=file("x.html","",'<script>alert("bad")</script>'),batch=localCollection([a,a],{collection});
 assert.equal(batch.handles.size,2);assert.equal(previewBlob(a,batch.nodes[1]).type,"text/plain");
 assert.throws(()=>localCollection([file("x.txt","root/../x.txt")],{directory:true,collection}),/Unsupported/);
 assert.throws(()=>localCollection(Array(1000).fill(a),{collection}),/smaller/);
 assert.throws(()=>localCollection([file("x.txt","root/x.txt"),file("x.txt","root/x.txt")],{directory:true,collection}),/Duplicate/);
});
test("local IDs and private file metadata cannot enter persisted research references",()=>{
 const id="local:"+collection+":1",state={visible:[id]};
 assert.ok(hasLocalState(state));assert.ok(hasLocalState({drillStack:[{state:{focus:id}}]}));assert.equal(hasLocalState({visible:4,positions:[null]}),false);
 assert.throws(()=>saveCanvas(normalizeResearch({}),"local",state),/session-only/);
 assert.equal(normalizeResearch({pins:[id],canvases:[{name:"private",state}],relations:[{id:"proposal-test",from:id,to:"work:urrt",predicate:"Research question",reason:"Private"}]}).pins.length,0);
 assert.equal(normalizeResearch({canvases:[{name:"private",state}]}).canvases.length,0);
 assert.throws(()=>putRelation(normalizeResearch({}),{id:"proposal-test",from:id,to:"work:urrt",predicate:"Research question",reason:"Private"}));
});

test("shared viewer policy admits only supported resource identities and inert formats",()=>{
 const batch=localCollection([file("x.png"),file("x.mp4"),file("x.svg"),file("x.docx")],{collection});
 const [,image,video,svg,doc]=batch.nodes;
 assert.equal(resourceViewer(image).kind,"image");assert.ok(resourceViewer(image).quick);assert.equal(resourceViewer(video).kind,"video");assert.equal(resourceViewer(svg).kind,"text");assert.equal(resourceViewer(svg).quick,true);assert.equal(resourceViewer(doc),null);
 assert.equal(resourceViewer({...svg,mime:"image/svg+xml"}),null);assert.equal(resourceViewer({...image,format:"Video"}),null);
 const pub={type:"material",format:"Image",record:{id:"example"},item:{file:"x.png"},url:"publications/example/x.png"};
 assert.equal(resourceViewer(pub).source,"published");assert.equal(resourceViewer({...pub,url:"https://example.com/x.png"}),null);assert.equal(resourceViewer({...pub,visibility:"session-private"}),null);assert.equal(publishedFormat("x.svg").mime,null);assert.equal(resourceViewer({type:"external",mime:"image/png",url:"https://example.com/x.png"}),null);
});

test("thumbnail eligibility and viewport budget do not change resource types",()=>{
 const b=localCollection([file("x.png"),file("x.gif"),file("x.svg"),file("x.mp4")],{collection});const [,png,gif,svg,video]=b.nodes;
 assert.ok(thumbnailEligible(png));assert.equal(thumbnailEligible({...png,size:5*1024*1024}),false);assert.equal(thumbnailEligible(gif),false);assert.equal(thumbnailEligible(svg),false);assert.equal(thumbnailEligible(video),false);
 const p=Array.from({length:20},(_,i)=>({id:String(i),x:i,y:10}));
 assert.deepEqual(thumbnailTargets(p,[0,0,20,20],.1,"0"),[]);
 const targets=thumbnailTargets(p,[0,0,20,20],1,"0");assert.equal(targets.length,12);assert.equal(targets[0],"0");
 assert.deepEqual(thumbnailTargets(p,[100,100,20,20],1,"0"),[]);
 assert.equal(resourceViewer({id:"local:"+collection+":1001",type:"local-section",local:true,visibility:"session-private",text:"data"}).source,"section");
});

test("explicit text capture reuses private file indexing and never grants public access",async()=>{
 const title="PRIVATE_CAPTURE_TITLE",text="# Source\nPRIVATE_CAPTURE_BODY <script>never execute</script>";
 const b=selectedTextCollection(title,text,{collection});
 assert.equal(b.nodes.length,2);assert.equal(b.nodes[0].label,title);assert.match(b.nodes[0].description,/origin not verified/);
 const n=b.nodes[1];assert.equal(n.label,"Selection.txt");assert.equal(n.mime,"text/plain");assert.equal(n.visibility,"session-private");
 assert.equal(await previewBlob(b.handles.get(n.id),n).text(),text);
 const g=makeGraph({records:{},current:[],sources:{}});g.ingestLocal(b);
 assert.equal(createCommands(g).execute("nexus_search",{query:title}).items.length,0);
 assert.throws(()=>createCommands(g).execute("nexus_inspect",{id:n.id}),/public investigation scope/);
 const result=await extractContent(b.handles.get(n.id),n),sections=g.ingestSections(n.id,result);
 assert.ok(sections.some(s=>s.text.includes("PRIVATE_CAPTURE_BODY")));
 const scoped=createCommands(g,{scope:privateScope(g,collection)});
 assert.ok(scoped.execute("nexus_inspect",{id:sections[0].id}).node.text.includes("PRIVATE_CAPTURE_BODY"));
 assert.throws(()=>saveCanvas(normalizeResearch({}),"capture",{visible:[n.id]}),/session-only/);
 g.removeLocal(collection);assert.equal(g.nodes.size,0);assert.equal(g.edges.size,0);
 assert.throws(()=>scoped.execute("nexus_inspect",{id:n.id}),/scope/);
 for(const [label,body] of [["","body"],["x".repeat(181),"body"],["bad\nlabel","body"],["label","  "],["label","x".repeat(CONTENT_BYTES+1)],["label","é".repeat(CONTENT_BYTES)]])assert.throws(()=>selectedTextCollection(label,body,{collection}));
});
