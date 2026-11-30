import test from "node:test";
import assert from "node:assert/strict";
import {searchProvider,expandProvider,parseExternal,externalId,providerSource,PROVIDERS} from "../site/providers.mjs";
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
 if(u.hostname==="en.wikibooks.org"||u.hostname==="en.wikivoyage.org"){
  const p={pageid:123,title:"Fixture specialized article",lastrevid:789,pageprops:{wikibase_item:"Q1"}};
  if(u.searchParams.get("generator")==="links")return response({query:{pages:[{pageid:125,title:"Related page"}]}});
  return response({query:{pages:[p]}});
 }
 if(u.hostname==="api.crossref.org"){
  const work={DOI:"10.1234/fixture",title:["Fixture paper"],author:[{given:"A",family:"Researcher"}],type:"journal-article",published:{"date-parts":[[2025,1,1]]},indexed:{"date-time":"2026-01-01T00:00:00Z"},abstract:"<script>Must not include</script>",reference:[{DOI:"10.1234/other","article-title":"Earlier paper"},{unstructured:"Non DOI reference"}]};
  return response({message:u.pathname==="/works"?{items:[work]}:work});
 }
 if(u.hostname==="api.tvmaze.com"){
  const show={id:1,name:"Fixture show",summary:"<script>Excluded</script>",genres:["Fantasy"],premiered:"2025-01-01"};
  if(u.pathname==="/search/shows")return response([{show}]);
  if(u.pathname==="/shows/1/seasons")return response([{id:2,number:1,name:"First season"}]);
  if(u.pathname==="/seasons/2")return response({id:2,number:1,_links:{show:{href:"https://api.tvmaze.com/shows/1",name:"Fixture show"}}});
  return response(show);
 }
 if(u.hostname==="api.gbif.org"){
  const v={key:100,canonicalName:"Fixture species",rank:"SPECIES",parentKey:101,genusKey:101,genus:"Fixture genus",datasetKey:"fixture-dataset",taxonomicStatus:"ACCEPTED"};
  return response(u.pathname.endsWith("/search")?{results:[v]}:v);
 }
 if(u.hostname==="www.ebi.ac.uk"){
  const v={source:"MED",id:"100",title:"Fixture life science",doi:"10.1234/fixture",pubYear:"2025",authorString:"Fixture A."};
  if(u.pathname.endsWith("/references"))return response({hitCount:1,referenceList:{reference:[{source:"MED",id:"101",title:"Referenced paper"}]}});
  if(u.pathname.endsWith("/article/MED/100"))return response({resultList:{result:[v]}});
  if(u.pathname.endsWith("/article/PPR/PPR200"))return response({resultList:{result:[]}});
  if(u.pathname.endsWith("/search")&&u.searchParams.get("query")==="preprint fixture")return response({resultList:{result:[{source:"PPR",id:"PPR200",title:"Fixture preprint",doi:"10.1234/fixture"}]}});
  if(u.pathname.endsWith("/search"))return response({resultList:{result:[v]}});
  throw Error("Unexpected Europe PMC endpoint");
 }
 if(u.hostname==="openlibrary.org"){
  const v={key:"/works/OL100W",title:"Fixture book",authors:[{author:{key:"/authors/OL101A"}}]};
  if(u.pathname==="/search.json")return response({docs:[v]});
  if(u.pathname==="/authors/OL101A.json")return response({key:"/authors/OL101A",name:"Fixture author"});
  if(u.pathname==="/authors/OL101A/works.json")return response({size:1,entries:[v]});
  return response(v);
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

test("configuration-driven wiki variants and research and TV adapters preserve scope and attribution",async()=>{
 const b=(await searchProvider("wikibooks","fixture"))[0],v=(await searchProvider("wikivoyage","fixture"))[0],c=(await searchProvider("crossref","fixture"))[0],t=(await searchProvider("tvmaze","fixture"))[0];
 assert.notEqual(b.id,v.id);assert.equal(b.id,"external:wikibooks:123");assert.equal(providerSource(b),"https://en.wikibooks.org/?oldid=789");
 assert.equal(c.id,"external:crossref:10.1234/fixture");assert.equal(providerSource(c),"https://doi.org/10.1234/fixture");assert.ok(c.metadataUpdated);assert.equal(c.revision,undefined);
 assert.ok(!JSON.stringify(c).includes("Must not include"));assert.equal(t.id,"external:tvmaze:show/1");assert.ok(!JSON.stringify(t).includes("Excluded"));
 const batches=await Promise.all([b,v,c,t].map(n=>expandProvider(n.id)));
 assert.ok(batches[0].edges.some(e=>e.to==="external:wikibooks:125"));assert.ok(batches[1].edges.some(e=>e.to==="external:wikivoyage:125"));
 assert.ok(batches[0].edges.some(e=>e.to==="external:wikidata:Q1"));
 assert.ok(batches[2].edges.some(e=>e.to==="external:crossref:10.1234/other"&&e.predicate.includes("Cites")));assert.equal(batches[2].truncated,true);
 assert.ok(batches[3].edges.some(e=>e.to==="external:tvmaze:season/2"));assert.ok((await expandProvider("external:tvmaze:season/2")).edges.some(e=>e.to===t.id));
 const graph=makeGraph({records:{},current:[],sources:{}});for(const batch of batches)graph.ingest(batch);
 assert.ok(graph.path(b.id,v.id));assert.equal(graph.nodes.get(c.id).assessment,undefined);assert.equal(Object.keys(PROVIDERS).length,10);
 assert.equal(parseExternal("external:crossref:10.1234/../x"),null);assert.equal(parseExternal("external:tvmaze:show/../x"),null);assert.equal(parseExternal("external:wikibooks:1e2"),null);
 assert.ok(seen.filter(x=>x.u.hostname==="en.wikibooks.org").every(x=>!String(x.u.searchParams.get("prop")).includes("extracts")));
});

test("taxonomy, biomedical literature, and library metadata retain exact identities",async()=>{
 const b=(await searchProvider("gbif","fixture"))[0],e=(await searchProvider("europepmc","fixture"))[0],l=(await searchProvider("openlibrary","fixture"))[0];
 assert.equal(b.id,"external:gbif:100");assert.equal(e.id,"external:europepmc:MED/100");assert.equal(l.id,"external:openlibrary:works/OL100W");
 const [gb,ep,ol]=await Promise.all([b,e,l].map(n=>expandProvider(n.id)));
 assert.ok(gb.edges.some(x=>x.to==="external:gbif:101"&&x.predicate==="Genus"));assert.equal(gb.nodes[0].datasetKey,"fixture-dataset");
 assert.ok(ep.edges.some(x=>x.to==="external:crossref:10.1234/fixture"));assert.ok(ep.edges.some(x=>x.to==="external:europepmc:MED/101"));
 assert.ok(ol.edges.some(x=>x.to==="external:openlibrary:authors/OL101A"));
 const author=await expandProvider("external:openlibrary:authors/OL101A");assert.ok(author.edges.some(x=>x.to===l.id));
 assert.equal(parseExternal("external:openlibrary:works/../x"),null);assert.equal(parseExternal("external:europepmc:MED/undefined"),null);
 const graph=makeGraph({records:{},current:[],sources:{}});for(const batch of [gb,ep,ol,author])graph.ingest(batch);
 assert.equal(graph.nodes.get(e.id).assessment,undefined);assert.ok(graph.path(l.id,author.root));
});

test("Europe PMC uses exact recent search metadata if detail is unavailable",async()=>{
 const [n]=await searchProvider("europepmc","preprint fixture");
 const b=await expandProvider(n.id);assert.equal(b.root,n.id);assert.equal(b.nodes[0].label,"Fixture preprint");assert.ok(b.nodes[0].partialReason.includes("search metadata"));assert.equal(b.truncated,true);
 await assert.rejects(expandProvider("external:europepmc:PPR/PPR999"),/Article unavailable/);
});
