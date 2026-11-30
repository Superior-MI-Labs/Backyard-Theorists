import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:8772/";
const server=spawn("python3",["-m","http.server","8772","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage(),unexpected=[],account=[],model=[];
 const fixture={format:"nexus-private-metadata-v1",provider:"gmail",retrieved:"2026-11-29T00:00:00Z",partial:true,resources:[{kind:"thread",label:"PRIVATE_THREAD",parent:null,description:"Thread metadata"},{kind:"message",label:"PRIVATE_MESSAGE",parent:0,description:"PRIVATE_SENDER"}]};
 let selected;
 await page.route("**/*",route=>{
  const u=route.request().url();
  if(u===origin+"api/nexus/account"){const v=route.request().postDataJSON();account.push(v);assert.equal(route.request().headers()["x-nexus-pairing"],"a".repeat(43));return route.fulfill({json:v.action==="disconnect"?{disconnected:true}:fixture})}
  if(u==="http://127.0.0.1:11434/api/chat"){
   const v=route.request().postDataJSON();model.push(v);
   const call=model.length===1?{name:"nexus_search",arguments:{query:"PRIVATE_MESSAGE"}}:model.length===2?{name:"nexus_inspect",arguments:{id:selected}}:{name:"nexus_finish",arguments:{finding:"Private fixture finding.",citations:[selected]}};
   return route.fulfill({json:{message:{tool_calls:[{function:call}]}},headers:{"access-control-allow-origin":new URL(origin).origin}});
  }
  if(u.startsWith(origin))return route.continue();
  unexpected.push(u);return route.abort()
 });
 await page.goto(origin+"#local");
 await page.getByText("Live account metadata (local companion)",{exact:true}).click();
 await page.getByRole("textbox",{name:"Account pairing code"}).fill("a".repeat(43));
 page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Refresh authorized metadata",exact:true}).click();
 await page.getByText("Account metadata refreshed.",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Explore collection",exact:true}).click();
 const thread=page.locator('.graph-node[aria-label="Private folder: PRIVATE_THREAD"]');await thread.waitFor();
 await page.getByRole("button",{name:"Fit",exact:true}).click();await thread.locator("circle").nth(1).click();
 await page.locator("#details").getByRole("button",{name:"Drill into folder",exact:true}).click();
 const msg=page.locator('.graph-node[aria-label="Private account resource: PRIVATE_MESSAGE"]');await msg.waitFor();selected=await msg.getAttribute("data-node");
 await page.getByRole("button",{name:"Local files",exact:true}).first().click();
 await page.getByRole("button",{name:"Investigate this collection locally",exact:true}).click();
 await page.getByRole("textbox",{name:"Private investigation question"}).fill("Inspect PRIVATE_MESSAGE");
 await page.getByRole("textbox",{name:"Private local model tag"}).fill("fixture-model");
 page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Start private investigation",exact:true}).click();
 await page.getByText("Private fixture finding.",{exact:true}).waitFor();
 assert.equal(model.length,3);
 assert.ok(model.every(v=>v.tools.every(t=>!["nexus_discover","nexus_retrieve","nexus_propose_relationship"].includes(t.function.name))));
 assert.ok(model[2].messages.some(m=>m.role==="tool"&&m.content.includes("PRIVATE_SENDER")));
 assert.ok(!(await page.evaluate(()=>JSON.stringify(localStorage))).includes("PRIVATE_"));
 assert.ok(!(await page.evaluate(()=>JSON.stringify(history.state))).includes("PRIVATE_"));
 await page.getByRole("button",{name:"Investigations",exact:true}).first().click();
 assert.equal(await page.getByText("Private fixture finding.",{exact:true}).count(),0);
 await page.getByRole("button",{name:"Local files",exact:true}).first().click();
 assert.equal(await page.getByText("Private fixture finding.",{exact:true}).count(),0);
 page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Disconnect authorized account",exact:true}).click();
 await page.getByText(/Disconnected\. Revoke/).waitFor();
 assert.equal(await page.getByRole("button",{name:"Explore collection",exact:true}).count(),0);
 assert.deepEqual(account.map(v=>v.action),["refresh","disconnect"]);assert.deepEqual(unexpected,[]);
 console.log("Paired live metadata and private investigation qualification passed");
}finally{await browser?.close();server.kill()}
