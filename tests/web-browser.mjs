import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:8769/",rev="a".repeat(40);
const server=spawn("python3",["-m","http.server","8769","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage(),unexpected=[],requests=[];
 await page.route("**/*",route=>{
  const u=new URL(route.request().url());if(u.origin===new URL(origin).origin)return route.continue();
  if(u.hostname!=="api.github.com"){unexpected.push(u.href);return route.abort()}
  requests.push(u.href);let json;
  if(u.pathname.toLowerCase()==="/repos/fixture/repository")json={full_name:"Fixture/Repository",id:123,private:false,default_branch:"main",license:{spdx_id:"MIT"}};
  else if(u.pathname.endsWith("/branches/main"))json={commit:{sha:rev}};
  else if(u.pathname.endsWith("/contents"))json=[{type:"dir",name:"docs",path:"docs",sha:"b".repeat(40)}];
  else if(u.pathname.endsWith("/contents/docs"))json=[{type:"file",name:"notes.md",path:"docs/notes.md",sha:"c".repeat(40),size:40}];
  else if(u.pathname.endsWith("/contents/docs/notes.md"))json={type:"file",path:"docs/notes.md",size:40,sha:"c".repeat(40),encoding:"base64",content:Buffer.from("<script>window.__remoteExecuted=true</script>").toString("base64")};
  else {unexpected.push(u.href);return route.abort()}
  return route.fulfill({json,headers:{"access-control-allow-origin":"*"}});
 });
 await page.goto(origin+"#discover");
 await page.getByRole("textbox",{name:"Public website URL"}).fill("https://github.com/Fixture/Repository");
 await page.getByRole("button",{name:"Explore public URL",exact:true}).click();
 await page.locator('[data-node="external:github:repo/fixture/repository"]').waitFor();
 await page.locator("#details").getByRole("button",{name:"Retrieve relationships",exact:true}).click();
 const dir=page.locator('[data-node="external:github:dir/fixture/repository/'+rev+'/docs"]');await dir.waitFor();
 await page.getByRole("button",{name:"Fit",exact:true}).click();await dir.locator("circle").nth(1).click();
 await page.locator("#details").getByRole("button",{name:"Retrieve relationships",exact:true}).click();
 const file=page.locator('[data-node="external:github:file/fixture/repository/'+rev+'/docs/notes.md"]');await file.waitFor();
 await page.getByRole("button",{name:"Fit",exact:true}).click();await file.locator("circle").nth(1).click();
 await page.locator("#details").getByRole("button",{name:"Retrieve file preview",exact:true}).click();
 await page.locator("#details .text-preview").waitFor();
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
 assert.deepEqual(unexpected,[]);
 console.log("Website browser qualification passed: explicit URL resolution, pinned repository browsing, inert source, link-only isolation");
}finally{await browser?.close();server.kill()}
