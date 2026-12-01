import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:8769/",rev="a".repeat(40);
const server=spawn("python3",["-m","http.server","8769","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage(),unexpected=[],requests=[],videoRequests=[],televisionRequests=[];
 await page.route("**/*",route=>{
  const u=new URL(route.request().url());if(u.origin===new URL(origin).origin)return route.continue();
  if(u.origin==="https://www.youtube.com"&&u.pathname==="/oembed"){videoRequests.push(u.href);return route.fulfill({json:{type:"video",title:"Fixture video",author_name:"Fixture creator",author_url:"https://www.youtube.com/@fixture",html:"<script>window.__remoteExecuted=true</script>"},headers:{"access-control-allow-origin":"*"}})}
  if(u.origin==="https://www.youtube-nocookie.com"&&u.pathname==="/embed/M7lc1UVf-VE"){videoRequests.push(u.href);return route.fulfill({contentType:"text/html",body:"<!doctype html><title>Fixture player</title>"})}
  if(u.origin==="https://api.tvmaze.com"){
   televisionRequests.push(u.href);
   const show={id:1,name:"Fixture series"},season={id:2,number:1,_links:{show:{href:"https://api.tvmaze.com/shows/1"}}},episode={id:100,name:"Fixture episode",season:1,number:1,runtime:42};
   const json=u.pathname==="/seasons/2"?season:u.pathname==="/seasons/2/episodes"?[episode]:u.pathname==="/episodes/100"?{...episode,_embedded:{show}}:null;
   if(json)return route.fulfill({json,headers:{"access-control-allow-origin":"*"}});
   unexpected.push(u.href);return route.abort();
  }
  if(u.hostname!=="api.github.com"){unexpected.push(u.href);return route.abort()}
  requests.push(u.href);let json;
  if(u.pathname.toLowerCase()==="/repos/fixture/repository")json={full_name:"Fixture/Repository",id:123,private:false,default_branch:"main",license:{spdx_id:"MIT"}};
  else if(u.pathname.endsWith("/branches/main"))json={commit:{sha:rev}};
  else if(u.pathname.endsWith("/contents"))json=[{type:"dir",name:"docs",path:"docs",sha:"b".repeat(40)}];
  else if(u.pathname.endsWith("/contents/docs"))json=[{type:"file",name:"notes.md",path:"docs/notes.md",sha:"c".repeat(40),size:40}];
  else if(u.pathname.endsWith("/contents/docs/notes.md"))json={type:"file",path:"docs/notes.md",size:76,sha:"c".repeat(40),encoding:"base64",content:Buffer.from("<script>window.__remoteExecuted=true</script>\nhttps://example.org/doc-reference\n").toString("base64")};
  else {unexpected.push(u.href);return route.abort()}
  return route.fulfill({json,headers:{"access-control-allow-origin":"*"}});
 });
 await page.goto(origin+"#discover");
 await page.getByRole("textbox",{name:"Public website URL"}).fill("https://github.com/Fixture/Repository");
 await page.getByRole("button",{name:"Explore public URL",exact:true}).click();
 await page.locator('[data-node="external:github:repo/fixture/repository"]').waitFor();
 await page.locator("#details").getByRole("button",{name:"Retrieve relationships",exact:true}).click();
 const dir=page.locator('[data-node="external:github:dir/fixture/repository/'+rev+'/docs"]');await dir.waitFor();assert.equal(await dir.getAttribute("data-icon"),"folder");
 await page.getByRole("button",{name:"Fit",exact:true}).click();await dir.locator("circle").nth(1).click();
 await page.locator("#details").getByRole("button",{name:"Retrieve relationships",exact:true}).click();
 const file=page.locator('[data-node="external:github:file/fixture/repository/'+rev+'/docs/notes.md"]');await file.waitFor();assert.equal(await file.getAttribute("data-icon"),"file");assert.equal(await file.locator(".node-type").textContent(),"Markdown");
 await page.getByRole("button",{name:"Fit",exact:true}).click();await file.locator("circle").nth(1).click();
 await page.locator("#details").getByRole("button",{name:"Retrieve file preview",exact:true}).click();
 await page.locator("#details .text-preview").waitFor();
 const reference=page.locator('[data-node="external:web-link:'+encodeURIComponent("https://example.org/doc-reference")+'"]');await reference.waitFor();
 assert.equal(await reference.getAttribute("data-icon"),"globe");
 await page.locator("#details").getByText(/Literal reference in retrieved file/).first().waitFor();
 assert.ok((await page.locator("#details .text-preview").innerText()).includes("window.__remoteExecuted"));
 assert.equal(await page.evaluate(()=>window.__remoteExecuted),undefined);
 assert.ok(requests.filter(x=>x.includes("/contents")).every(x=>new URL(x).searchParams.get("ref")===rev));
 await page.getByRole("button",{name:"Discover external knowledge",exact:true}).click();
 const count=requests.length;
 await page.getByRole("textbox",{name:"Public website URL"}).fill("https://example.org/public");
 await page.getByRole("button",{name:"Explore public URL",exact:true}).click();
 await page.locator("#details").getByText("Link only. Nexus has not fetched or inspected this website.",{exact:true}).waitFor();
 assert.equal(await page.locator("#details").getByRole("button",{name:"Retrieve relationships",exact:true}).count(),0);
 await page.locator("#details").getByRole("button",{name:"Resolve supported resource",exact:true}).click();
 await page.getByText("No registered API for this URL. Open the original website in your browser.",{exact:true}).waitFor();
 assert.equal(requests.length,count);
 await page.getByRole("button",{name:"Discover external knowledge",exact:true}).click();
 const directUrl="https://github.com/Fixture/Repository/blob/"+rev+"/docs/notes.md";
 await page.getByRole("textbox",{name:"Public website URL"}).fill(directUrl);
 await page.getByRole("button",{name:"Explore public URL",exact:true}).click();
 await page.locator("#details .text-preview").waitFor();
 assert.ok((await page.locator("#details .text-preview").innerText()).includes("window.__remoteExecuted"));
 assert.equal(requests.length,count,"Reopening a previously retrieved exact resource must not fetch its contents again");
 // A single URL operation works directly in the graph, without navigating to Discover.
 await page.getByRole("button",{name:"Search public sources",exact:true}).click();
 const graphSearch=page.getByRole("region",{name:"Graph search operation"});
 await graphSearch.getByRole("textbox",{name:"Public website URL"}).fill("https://example.org/graph-reference");
 const graphRequestCount=requests.length;
 await graphSearch.getByRole("button",{name:"Explore public URL",exact:true}).click();
 await page.locator("#details").getByText("Link only. Nexus has not fetched or inspected this website.",{exact:true}).waitFor();
 await graphSearch.waitFor({state:"hidden"});
 assert.equal(requests.length,graphRequestCount);
 await page.locator('[data-node="external:web-link:'+encodeURIComponent("https://example.org/graph-reference")+'"]').waitFor();
 // Closing a graph operation while its network request is outstanding must discard the result.
 let release,started;
 const gate=new Promise(resolve=>release=resolve),requestStarted=new Promise(resolve=>started=resolve);
 await page.route("https://api.github.com/repos/fixture/delayed",async route=>{
  started();await gate;await route.fulfill({json:{full_name:"Fixture/Delayed",private:false,id:321,default_branch:"main"},headers:{"access-control-allow-origin":"*"}});
 });
 await page.getByRole("button",{name:"Search public sources",exact:true}).click();
 await graphSearch.getByRole("textbox",{name:"Public website URL"}).fill("https://github.com/Fixture/Delayed");
 await graphSearch.getByRole("button",{name:"Explore public URL",exact:true}).click();
 await requestStarted;
 await page.getByRole("button",{name:"Search public sources",exact:true}).click();
 const finished=page.waitForResponse("https://api.github.com/repos/fixture/delayed");
 release();await finished;await page.waitForFunction(()=>!document.querySelector('[data-node="external:github:repo/fixture/delayed"]'));
 await page.getByRole("button",{name:"Search public sources",exact:true}).click();
 await graphSearch.getByRole("textbox",{name:"Public website URL"}).fill("https://github.com/Fixture/Delayed");
 await graphSearch.getByRole("button",{name:"Explore public URL",exact:true}).click();
 await page.locator('[data-node="external:github:repo/fixture/delayed"]').waitFor();
 await graphSearch.waitFor({state:"hidden"});
 await page.getByRole("button",{name:"Search public sources",exact:true}).click();
 await graphSearch.getByRole("textbox",{name:"Public website URL"}).fill("https://www.youtube.com/watch?v=M7lc1UVf-VE");
 await graphSearch.getByRole("button",{name:"Explore public URL",exact:true}).click();
 const video=page.locator('[data-node="external:youtube:M7lc1UVf-VE"]');await video.waitFor();assert.equal(await video.getAttribute("data-icon"),"film");
 assert.equal(videoRequests.length,0);
 const details=page.locator("#details");await details.getByRole("button",{name:"Retrieve video metadata and creator",exact:true}).waitFor();
 await details.getByRole("button",{name:"Investigate in graph",exact:true}).click();
 const investigation=page.getByRole("region",{name:"Graph investigation panel"});await investigation.waitFor();
 const prepare=investigation.getByRole("region",{name:"Investigation source preparation"});await prepare.waitFor();
 const question=investigation.getByRole("textbox",{name:"Investigation question"});
 await question.fill("Describe the available video context");
 assert.equal(videoRequests.length,0);
 await prepare.getByRole("button",{name:"Retrieve selected source",exact:true}).click();
 await prepare.getByText("The provider returned a partial result. Consult the original source for additional context.",{exact:true}).waitFor();
 assert.equal(await question.inputValue(),"Describe the available video context");
 assert.equal(await investigation.getByRole("heading",{name:"Unreviewed finding",exact:true}).count(),0);
 assert.equal(await prepare.getByRole("button",{name:"Retrieve selected source",exact:true}).count(),0);
 await investigation.getByRole("button",{name:"Close investigation panel",exact:true}).click();
 const creator=page.locator('[data-node="external:web-link:'+encodeURIComponent("https://www.youtube.com/@fixture")+'"]');
 await creator.waitFor();assert.equal(await creator.getAttribute("data-icon"),"user");
 assert.equal(await video.locator("title").textContent(),"Fixture video");assert.equal(videoRequests.length,1);
 assert.equal(await details.locator("iframe").count(),0);
 const playerLoaded=page.waitForResponse("https://www.youtube-nocookie.com/embed/M7lc1UVf-VE");
 await details.getByRole("button",{name:"Load YouTube player",exact:true}).click();await playerLoaded;
 assert.equal(await details.locator("iframe").getAttribute("src"),"https://www.youtube-nocookie.com/embed/M7lc1UVf-VE");
 await details.getByRole("button",{name:"Close YouTube player",exact:true}).click();assert.equal(await details.locator("iframe").count(),0);
 assert.equal(await page.evaluate(()=>window.__remoteExecuted),undefined);
 await page.getByRole("button",{name:"Search public sources",exact:true}).click();
 await graphSearch.getByRole("textbox",{name:"Public website URL"}).fill("https://api.tvmaze.com/seasons/2");
 await graphSearch.getByRole("button",{name:"Explore public URL",exact:true}).click();
 const seasonNode=page.locator('[data-node="external:tvmaze:season/2"]');await seasonNode.waitFor();assert.equal(await seasonNode.getAttribute("data-icon"),"folder");
 assert.equal(televisionRequests.length,1);
 await details.getByRole("button",{name:"Retrieve relationships",exact:true}).click();
 const episodeNode=page.locator('[data-node="external:tvmaze:episode/100"]');await episodeNode.waitFor();assert.equal(await episodeNode.getAttribute("data-icon"),"film");
 assert.equal(televisionRequests.length,2);
 await page.getByRole("button",{name:"Fit",exact:true}).click();await episodeNode.locator("circle").nth(1).click();
 await details.getByRole("button",{name:"Retrieve relationships",exact:true}).click();
 await details.getByText(/Episode of series/).first().waitFor();
 assert.ok(televisionRequests.includes("https://api.tvmaze.com/episodes/100?embed=show"));
 assert.deepEqual(unexpected,[]);
 console.log("Website browser qualification passed: explicit URL resolution, pinned repository browsing, inert source, link-only isolation");
}finally{await browser?.close();server.kill()}
