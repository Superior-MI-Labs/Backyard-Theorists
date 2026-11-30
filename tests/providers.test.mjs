import test from "node:test";
import assert from "node:assert/strict";
import {searchProvider,expandProvider,parseExternal,externalId} from "../site/providers.mjs";
import {makeGraph} from "../site/graph.mjs";
const response=x=>new Response(JSON.stringify(x),{headers:{"content-type":"application/json"}});
const seen=[];
globalThis.fetch=async (url,options)=>{
 const u=new URL(url);seen.push({u,options});
 if(u.hostname==="www.wikidata.org"){
  if(u.searchParams.get("action")==="wbsearchentities")return response({search:[{id:"Q1",label:"Fixture entity",description:"Fixture description"}]});
  if(u.searchParams.get("ids")==="Q3"){
   if(u.searchParams.get("props").includes("claims"))return new Response("x".repeat(2*1024*1024+1));
   return response({entities:{Q3:{id:"Q3",lastrevid:100,labels:{en:{value:"Large entity"}}}}});
  }
  if(u.searchParams.get("action")==="wbgetclaims")return response({claims:u.searchParams.get("property")==="P31"?{P31:[{id:"Q3$abc",rank:"normal",mainsnak:{datavalue:{value:{id:"Q2"}}}}]}:{}});
  if(u.searchParams.get("ids")==="Q1")return response({entities:{Q1:{id:"Q1",lastrevid:99,labels:{en:{value:"Fixture entity"}},claims:{P31:[{id:"Q1$abc",rank:"normal",mainsnak:{datavalue:{value:{id:"Q2"}}},qualifiers:{P580:[{}]},references:[{hash:"ref"}]}]}}}});
  return response({entities:{Q2:{labels:{en:{value:"Fixture type"}}},P31:{labels:{en:{value:"instance of"}}}}});
 }
 if(u.hostname==="en.wikipedia.org"){
  const p={pageid:123,title:"Fixture article",extract:"An excerpt <script>inert</script>",lastrevid:456,pageprops:{wikibase_item:"Q1"}};
  if(u.searchParams.get("generator")==="links")return response({query:{pages:[{pageid:124,title:"Linked article",lastrevid:457}]},continue:{gplcontinue:"x"}});
  return response({query:{pages:[p]}});
 }
 if(u.hostname==="www.dnd5eapi.co"){
  if(u.pathname.endsWith("/spells/fireball"))return response({index:"fireball",name:"Fireball",desc:["Fixture rule description"],level:3,school:{name:"Evocation",url:"/api/2014/magic-schools/evocation"}});
  if(u.pathname.endsWith("/spells"))return response({results:[{index:"fireball",name:"Fireball"}]});
  return response({results:[]});
 }
 throw Error("Unexpected URL");
};
test("read-only adapters normalize distinct identities, provenance, scope and links",async()=>{
 const wd=await searchProvider("wikidata","fixture"),wp=await searchProvider("wikipedia","fixture"),dnd=await searchProvider("dnd5e","fireball");
 assert.equal(wd[0].id,"external:wikidata:Q1");assert.equal(wp[0].id,"external:wikipedia:123");assert.equal(dnd[0].id,"external:dnd5e:spells/fireball");
 assert.ok(wp[0].license.includes("CC BY-SA"));assert.ok(dnd[0].scope.includes("2014"));assert.equal(wp[0].revision,456);
 const a=await expandProvider(wd[0].id),b=await expandProvider(wp[0].id),c=await expandProvider(dnd[0].id);
 assert.equal(a.edges[0].predicate,"instance of");assert.equal(a.edges[0].statementId,"Q1$abc");assert.ok(a.edges[0].references.includes("ref"));
 assert.ok(b.edges.some(e=>e.to==="external:wikidata:Q1"));assert.ok(b.edges.some(e=>e.predicate==="Article links to"));assert.equal(b.truncated,true);
 assert.ok(c.edges.some(e=>e.to==="external:dnd5e:magic-schools/evocation"));assert.ok(c.nodes[0].properties.some(p=>p.property==="level"));
 assert.ok(seen.every(({u,options})=>u.protocol==="https:"&&options.credentials==="omit"&&options.referrerPolicy==="no-referrer"));
 assert.ok(seen.filter(({u})=>u.hostname.endsWith("wiki.org")||u.hostname.endsWith("wikidata.org")||u.hostname.endsWith("wikipedia.org")).every(({u})=>u.searchParams.get("origin")==="*"));
 const data={records:{},current:[],sources:{}};const g=makeGraph(data);const original=JSON.stringify(data);
 g.ingest(a);g.ingest(b);g.ingest(c);assert.equal(g.nodes.get(wd[0].id).label,"Fixture entity");assert.equal(g.nodes.get(wd[0].id).type,"external");
 assert.equal(g.search({collection:"external",query:"fireball"}).length,1);assert.ok(g.path(wp[0].id,"external:wikidata:Q2"));
 assert.equal(g.nodes.get(wd[0].id).assessment,undefined);assert.equal(JSON.stringify(data),original);
 const n=g.nodes.size,e=g.edges.size;g.ingest(a);assert.equal(g.nodes.size,n);assert.equal(g.edges.size,e);
 g.ingest({...a,edges:[]});assert.ok(!g.neighbors(wd[0].id).some(v=>v.node.id==="external:wikidata:Q2"));assert.ok(g.neighbors(wd[0].id).some(v=>v.node.id===wp[0].id));
 assert.throws(()=>g.ingest({nodes:[],edges:[{from:wd[0].id,to:"invalid",type:"external-link",origin:"external",predicate:"x",source:"x"}]}));
});
test("reject unsupported IDs and provider failures; repeat query uses cache",async()=>{
 assert.equal(parseExternal("external:wikidata:../../x"),null);assert.equal(parseExternal("external:dnd5e:spells/../../x"),null);assert.equal(parseExternal("external:unknown:Q1"),null);
 const before=seen.length;await searchProvider("wikidata","fixture");assert.equal(seen.length,before);
 await assert.rejects(expandProvider("external:wikidata:bad"));
 const original=globalThis.fetch;globalThis.fetch=async()=>new Response("rate limit",{status:429});
 try{await assert.rejects(searchProvider("wikipedia","new query"),/429/)}finally{globalThis.fetch=original}
});

test("oversized Wikidata entities fall back to bounded structural statements",async()=>{
 const b=await expandProvider("external:wikidata:Q3");assert.equal(b.truncated,true);assert.ok(b.nodes[0].partialReason);assert.equal(b.nodes[0].revision,100);assert.ok(b.edges.some(e=>e.to==="external:wikidata:Q2"));assert.equal(seen.filter(x=>x.u.searchParams.get("action")==="wbgetclaims"&&x.u.searchParams.get("entity")==="Q3").length,4);
});
