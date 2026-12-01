import test from "node:test";
import assert from "node:assert/strict";
import {searchProvider,expandProvider,parseExternal,externalId,providerSource,PROVIDERS,resolvePublicUrl,youtubeEmbed} from "../site/providers.mjs";
import {makeGraph,drillMembers} from "../site/graph.mjs";
import {can} from "../site/capabilities.mjs";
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
  if(u.pathname==="/seasons/2/episodes")return response(Array.from({length:25},(_,i)=>({id:100+i,season:1,number:i+1,name:"Fixture episode "+(i+1),airdate:"2025-01-01",runtime:42,summary:"<script>Excluded episode markup</script>"})));
  if(u.pathname==="/episodes/100")return response({id:100,season:1,number:1,name:"Fixture episode 1",airdate:"2025-01-01",runtime:42,summary:"<script>Excluded episode markup</script>",...(u.searchParams.get("embed")==="show"?{_embedded:{show}}:{})});
  if(u.pathname==="/seasons/3")return response({id:3,number:2,_links:{show:{href:"https://api.tvmaze.com/shows/1",name:"Fixture show"}}});
  if(u.pathname==="/seasons/3/episodes")return new Response("Unavailable",{status:503});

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
 if(u.hostname==="api.github.com"){
  const repo={full_name:"Fixture/Repository",id:123,private:false,description:"Public fixture",default_branch:"main",license:{spdx_id:"MIT"}};
  const rev="a".repeat(40);
  if(u.pathname==="/search/repositories")return response({items:[repo]});
  if(u.pathname.toLowerCase()==="/repos/fixture/repository")return response(repo);
  if(u.pathname.endsWith("/branches/main"))return response({commit:{sha:rev}});
  if(u.pathname.endsWith("/contents"))return response([{type:"dir",path:"docs",name:"docs",sha:"b".repeat(40)},{type:"file",path:"README.md",name:"README.md",size:30,sha:"c".repeat(40)}]);
  if(u.pathname.endsWith("/contents/docs"))return response([{type:"file",path:"docs/notes.md",name:"notes.md",size:15,sha:"d".repeat(40)}]);
  if(u.pathname.endsWith("/contents/docs/notes.md"))return response({type:"file",path:"docs/notes.md",size:15,sha:"d".repeat(40),encoding:"base64",content:btoa("Inert <script>")});
  throw Error("Unexpected GitHub endpoint");
 }
 if(u.hostname==="en.wikipedia.org"){
  const p={pageid:123,title:"Fixture article",extract:"An excerpt <script>inert</script>",lastrevid:456,pageprops:{wikibase_item:"Q1"}};
  if(u.searchParams.get("generator")==="links")return response({query:{pages:[{pageid:124,title:"Linked article",lastrevid:457}]},continue:{gplcontinue:"x"}});
  if(u.searchParams.get("prop")==="extlinks")return response({query:{pages:[{pageid:123,extlinks:[{url:"https://github.com/Fixture/Repository"},{url:"https://example.org/public?token=secret"},{url:"http://example.org/"}]}]}});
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
 assert.ok(graph.path(b.id,v.id));assert.equal(graph.nodes.get(c.id).assessment,undefined);assert.equal(Object.values(PROVIDERS).filter(p=>p.searchable!==false).length,11);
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

test("public URL resolution, versioned repository paths and outbound links are bounded and inert",async()=>{
 const before=seen.length;
 const generic=await resolvePublicUrl("https://example.org/public");
 assert.equal(generic.provider,"web-link");assert.equal(seen.length,before);assert.equal(can(generic,"retrieve"),false);assert.equal(can(generic,"open-source"),true);
 assert.equal((await expandProvider(generic.id)).nodes[0].id,generic.id);assert.equal(seen.length,before);
 for(const value of ["javascript:alert(1)","https://user:pass@example.org/","https://example.org/?token=secret","https://127.0.0.1/","https://machine.local/","https://example.org/#private"])await assert.rejects(resolvePublicUrl(value));
 const [repo]=await searchProvider("github","fixture"),direct=await resolvePublicUrl("https://github.com/Fixture/Repository");
 assert.equal(repo.id,direct.id);assert.equal(can(repo,"retrieve"),true);
 const tree=await expandProvider(repo.id);assert.equal(tree.nodes[0].revision,"a".repeat(40));
 assert.ok(providerSource(tree.nodes[0]).endsWith("/tree/"+"a".repeat(40)));
 const dir=tree.nodes.find(n=>n.resourceKind==="directory"),b=await expandProvider(dir.id),file=b.nodes.find(n=>n.resourceKind==="file"),preview=await expandProvider(file.id);
 assert.equal(preview.nodes[0].previewText,"Inert <script>");assert.ok(providerSource(file).includes("/blob/"+"a".repeat(40)+"/docs/notes.md"));
 assert.ok(seen.filter(x=>x.u.hostname==="api.github.com"&&x.u.pathname.includes("/contents")).every(x=>x.u.searchParams.get("ref")==="a".repeat(40)));
 assert.equal(parseExternal("external:github:dir/fixture/repository/"+"a".repeat(40)+"/%2E%2E"),null);
 assert.equal(parseExternal("external:github:file/fixture/repository/"+"a".repeat(40)+"/a%2Fb"),null);
 const wiki=await resolvePublicUrl("https://en.wikipedia.org/wiki/Fixture"),w=await expandProvider(wiki.id);
 const outbound=w.nodes.filter(n=>n.provider==="web-link");assert.equal(outbound.length,1);assert.equal(outbound[0].url,"https://github.com/Fixture/Repository");
 const g=makeGraph({records:{},current:[],sources:{}});g.ingest(tree);g.ingest(b);g.ingest(preview);g.ingest(w);
 const scope={root:dir.id,group:JSON.stringify(["external","external-link","Repository contains"]),direction:"outgoing"};
 assert.deepEqual(drillMembers(g,scope),[dir.id,file.id]);
 assert.equal(g.nodes.get(file.id).assessment,undefined);assert.equal(can({local:true,type:"local-file"},"discover"),false);
 assert.ok(seen.every(x=>x.u.hostname!=="example.org"));
});

test("direct public resource locators preserve canonical identity and explicit retrieval boundaries",async()=>{
 const rev="a".repeat(40),root="https://github.com/Fixture/Repository",fileUrl=root+"/blob/"+rev+"/docs/notes.md",dirUrl=root+"/tree/"+rev+"/docs";
 const before=seen.filter(x=>x.u.pathname.includes("/contents")).length;
 const file=await resolvePublicUrl(fileUrl),dir=await resolvePublicUrl(dirUrl);
 assert.equal(file.id,"external:github:file/fixture/repository/"+rev+"/docs/notes.md");
 assert.equal(dir.id,"external:github:dir/fixture/repository/"+rev+"/docs");
 assert.equal(file.revision,rev);assert.match(file.description,/not retrieved/);assert.equal(file.previewText,undefined);
 assert.equal(seen.filter(x=>x.u.pathname.includes("/contents")).length,before);
 assert.equal((await resolvePublicUrl(root+"/blob/main/docs/notes.md")).provider,"web-link");
 await assert.rejects(resolvePublicUrl(root+"/blob/"+rev+"/docs%2Fnotes.md"),/Invalid commit-pinned/);
 await assert.rejects(resolvePublicUrl(fileUrl+"?token=secret"));
 const batch=await expandProvider(dir.id);assert.ok(batch.nodes.some(n=>n.id===file.id));
 const preview=await expandProvider(file.id);assert.equal(preview.nodes[0].previewText,"Inert <script>");
 const g=makeGraph({records:{},current:[],sources:{}});g.ingest(preview);g.ingest({nodes:[file],edges:[]});
 assert.equal(g.nodes.get(file.id).previewText,"Inert <script>");assert.doesNotMatch(g.nodes.get(file.id).description,/not retrieved/);
 const taxon=await resolvePublicUrl("https://www.gbif.org/species/100"),book=await resolvePublicUrl("https://openlibrary.org/works/OL100W"),author=await resolvePublicUrl("https://openlibrary.org/authors/OL101A");
 assert.equal(taxon.id,"external:gbif:100");assert.equal(book.id,"external:openlibrary:works/OL100W");assert.equal(author.id,"external:openlibrary:authors/OL101A");
 assert.ok((await expandProvider(book.id)).edges.some(e=>e.to===author.id));
 const original=globalThis.fetch;
 globalThis.fetch=async (url,options)=>{
  const u=new URL(url);if(u.pathname==="/repos/fixture/private")return response({full_name:"Fixture/Private",private:true});
  if(u.pathname==="/repos/fixture/unknown")return response({full_name:"Fixture/Unknown"});
  return original(url,options)
 };
 try{
  await assert.rejects(resolvePublicUrl("https://github.com/Fixture/Private/blob/"+rev+"/secret.txt"),/Public repository identity unavailable/);
  await assert.rejects(expandProvider("external:github:file/fixture/private/"+rev+"/secret.txt"),/Public repository identity unavailable/);
  await assert.rejects(resolvePublicUrl("https://github.com/Fixture/Unknown"),/Public repository identity unavailable/);
 }finally{globalThis.fetch=original}
});

test("provider-native rules, TV and literature URLs reuse exact metadata without following relationships",async()=>{
 const before=seen.filter(x=>/\/(references|seasons)$/.test(x.u.pathname)).length;
 const spell=await resolvePublicUrl("https://www.dnd5eapi.co/api/2014/spells/fireball");
 const show=await resolvePublicUrl("https://api.tvmaze.com/shows/1"),season=await resolvePublicUrl("https://api.tvmaze.com/seasons/2");
 const paper=await resolvePublicUrl("https://europepmc.org/article/MED/100");
 assert.equal(spell.id,"external:dnd5e:spells/fireball");assert.equal(spell.revision,"2014 SRD 5.1");
 assert.equal(show.id,"external:tvmaze:show/1");assert.equal(season.id,"external:tvmaze:season/2");
 assert.equal(paper.id,"external:europepmc:MED/100");
 assert.equal(seen.filter(x=>/\/(references|seasons)$/.test(x.u.pathname)).length,before);
 assert.equal((await resolvePublicUrl("https://www.dnd5eapi.co/api/2014/not-a-type/fixture")).provider,"web-link");
 assert.equal((await resolvePublicUrl("https://www.tvmaze.com/shows/1/example")).provider,"web-link");
 for(const url of ["https://api.tvmaze.com/shows/1?token=secret","https://europepmc.org/article/MED/100#private","https://www.dnd5eapi.co/api/2014/spells/fireball?token=secret"])await assert.rejects(resolvePublicUrl(url));
 assert.ok((await expandProvider(spell.id)).edges.some(e=>e.to==="external:dnd5e:magic-schools/evocation"));
 assert.ok((await expandProvider(show.id)).edges.some(e=>e.to===season.id));
 assert.ok((await expandProvider(paper.id)).edges.some(e=>e.to==="external:europepmc:MED/101"));
 await assert.rejects(resolvePublicUrl("https://api.tvmaze.com/shows/999"),/Unexpected TVmaze identity/);
 await assert.rejects(resolvePublicUrl("https://www.dnd5eapi.co/api/2014/spells/unknown"),/Unexpected provider identity/);
 await assert.rejects(resolvePublicUrl("https://europepmc.org/article/PPR/PPR999"),/Article unavailable/);
});

test("YouTube aliases share a video identity and retrieval exposes only provider-reported creator metadata",async()=>{
 const key="M7lc1UVf-VE",url="https://www.youtube.com/watch?v="+key,before=seen.length;
 const nodes=await Promise.all([url,"https://youtu.be/"+key+"?si=fixture","https://www.youtube.com/shorts/"+key,"https://m.youtube.com/watch?v="+key+"&t=10"].map(resolvePublicUrl));
 assert.ok(nodes.every(n=>n.id==="external:youtube:"+key&&n.url===url&&n.resourceKind==="video"));
 assert.equal(seen.length,before);assert.ok(can(nodes[0],"retrieve"));assert.equal(youtubeEmbed(nodes[0]),"https://www.youtube-nocookie.com/embed/"+key);
 assert.equal(youtubeEmbed({...nodes[0],key:"wrong"}),null);
 await assert.rejects(resolvePublicUrl(url+"&token=secret"));await assert.rejects(resolvePublicUrl(url+"&v="+key));
 assert.equal((await resolvePublicUrl("https://example.org/shorts/"+key)).provider,"web-link");
 const original=globalThis.fetch;let calls=[];
 globalThis.fetch=async (url,options)=>{const u=new URL(url);calls.push({u,options});return response({type:"video",title:"Fixture video",author_name:"Fixture creator",author_url:"https://www.youtube.com/@fixture",html:"<script>Never execute</script>",thumbnail_url:"https://untrusted.example/image"})};
 try{
  const result=await expandProvider(nodes[0].id);
  assert.equal(result.root,nodes[0].id);assert.equal(result.nodes[0].label,"Fixture video");assert.equal(result.nodes[1].resourceKind,"channel");assert.equal(result.edges[0].predicate,"Creator link reported by YouTube");assert.equal(result.truncated,true);
  assert.equal(calls.length,1);assert.equal(calls[0].u.origin,"https://www.youtube.com");assert.equal(calls[0].u.pathname,"/oembed");assert.equal(calls[0].u.searchParams.get("url"),url);assert.equal(calls[0].options.credentials,"omit");
  const creator=result.nodes[1],creatorGraph=makeGraph({records:{},current:[],sources:{}});creatorGraph.ingest(result);
 const reopened=await resolvePublicUrl(creator.url);assert.equal(reopened.resourceKind,"channel");creatorGraph.ingest({nodes:[reopened],edges:[]});assert.equal(creatorGraph.nodes.get(creator.id).label,"Fixture creator");assert.equal(creatorGraph.nodes.get(creator.id).resourceKind,"channel");
 assert.ok(!JSON.stringify(result).includes("Never execute"));assert.ok(!JSON.stringify(result).includes("untrusted.example"));
  const graph=makeGraph({records:{},current:[],sources:{}});graph.ingest(result);graph.ingest({nodes:[nodes[0]],edges:[]});assert.equal(graph.nodes.get(nodes[0].id).label,"Fixture video");
  globalThis.fetch=async()=>response({type:"video",title:"Another fixture",author_url:"https://evil.example/@fixture",html:"ignored"});
  const unsafe=await expandProvider("external:youtube:AAAAAAAAAAA");assert.equal(unsafe.edges.length,0);
  globalThis.fetch=async()=>new Response("Not available",{status:404});
  await assert.rejects(expandProvider("external:youtube:BBBBBBBBBBB"),/404/);
 }finally{globalThis.fetch=original}
});

test("retrieved public file references become inert bounded link nodes with revision and offset",async()=>{
 const rev="a".repeat(40),id="external:github:file/fixture/repository/"+rev+"/references.md";
 const body="See https://example.org/reference and 10.1234/example.\nhttps://example.org/reference\nhttps://example.org/?token=secret\nhttps://127.0.0.1/private\nhttps://example.org/page#private\nhttps://www.youtube.com/watch?v=M7lc1UVf-VE\nhttps://youtu.be/M7lc1UVf-VE\nhttps://www.youtube.com/watch?v=M7lc1UVf-VE&token=secret\nhttps://www.youtube.com/@fixture\n";
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,options)=>{
  const u=new URL(url);calls.push(u);
  if(u.pathname.endsWith("/contents/references.md"))return response({type:"file",path:"references.md",size:body.length,sha:"d".repeat(40),encoding:"base64",content:btoa(body)});
  return original(url,options)
 };
 try{
  const b=await expandProvider(id);
  assert.equal(b.root,id);assert.equal(b.nodes[0].previewText,body);assert.equal(b.edges.length,4);
  assert.equal(b.nodes.filter(n=>n.provider==="youtube").length,1);assert.ok(b.nodes.some(n=>n.id==="external:youtube:M7lc1UVf-VE"));assert.ok(b.nodes.some(n=>n.resourceKind==="channel"&&n.provider==="web-link"));
  assert.ok(b.nodes.some(n=>n.url==="https://example.org/reference"));assert.ok(b.nodes.some(n=>n.url==="https://doi.org/10.1234/example"));
  assert.ok(b.edges.every(e=>e.predicate==="Literal reference in retrieved file"&&e.revision===rev&&e.source===providerSource(b.nodes[0])&&Number.isSafeInteger(e.referenceOffset)));
  assert.ok(!JSON.stringify(b.edges).includes("token=secret"));assert.ok(calls.every(u=>u.origin==="https://api.github.com"));
  const graph=makeGraph({records:{},current:[],sources:{}});graph.ingest(b);assert.equal(graph.neighbors(id).length,4);
 }finally{globalThis.fetch=original}
});

test("television seasons expose bounded episode resources with independent exact identities",async()=>{
 const id="external:tvmaze:episode/100";
 const before=seen.length,episode=await resolvePublicUrl("https://api.tvmaze.com/episodes/100");
 assert.equal(episode.id,id);assert.equal(episode.resourceKind,"episode");assert.equal(episode.url,"https://api.tvmaze.com/episodes/100");
 assert.equal(seen.length,before+1);assert.equal(seen.at(-1).u.search,"");
 assert.ok(episode.properties.some(p=>p.property==="Runtime (minutes)"&&p.value==="42"));
 assert.ok(!JSON.stringify(episode).includes("Excluded episode markup"));
 const season=await expandProvider("external:tvmaze:season/2");assert.equal(season.truncated,true);assert.equal(season.edges.length,20);
 assert.equal(season.edges.filter(e=>e.predicate==="Has episode").length,19);
 assert.ok(season.edges.some(e=>e.to===id));assert.ok(season.edges.some(e=>e.to==="external:tvmaze:show/1"));
 const detail=await expandProvider(id);assert.equal(detail.root,id);assert.equal(detail.edges[0].predicate,"Episode of series");assert.equal(detail.edges[0].to,"external:tvmaze:show/1");
 assert.ok(seen.some(x=>x.u.pathname==="/episodes/100"&&x.u.searchParams.get("embed")==="show"));
 const g=makeGraph({records:{},current:[],sources:{}});g.ingest(season);g.ingest(detail);assert.equal(g.nodes.get(id).resourceKind,"episode");assert.ok(g.neighbors(id).some(v=>v.node.id==="external:tvmaze:season/2"));
 const unavailable=await expandProvider("external:tvmaze:season/3");assert.equal(unavailable.truncated,true);assert.match(unavailable.nodes[0].partialReason,/Episode list unavailable/);assert.ok(unavailable.edges.some(e=>e.to==="external:tvmaze:show/1"));
 await assert.rejects(resolvePublicUrl("https://api.tvmaze.com/episodes/999"),/Unexpected TVmaze identity/);
 await assert.rejects(resolvePublicUrl("https://api.tvmaze.com/episodes/100?token=secret"));
 assert.equal(parseExternal("external:tvmaze:episode/0"),null);
});
