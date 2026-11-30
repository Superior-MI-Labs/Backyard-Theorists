import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:8770/";
const server=spawn("python3",["-m","http.server","8770","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage(),remote=[];await page.route("**/*",route=>{if(!route.request().url().startsWith(origin)){remote.push(route.request().url());return route.abort()}return route.continue()});
 await page.goto(origin+"#local");
 const data={format:"nexus-private-metadata-v1",provider:"gmail",retrieved:"2026-11-29T00:00:00Z",partial:true,resources:[{kind:"thread",label:"Private fixture thread",parent:null,description:"Thread metadata"},{kind:"message",label:"Private fixture message",parent:0,description:"From: fixture sender <script>window.__mailExecuted=true</script>"}]};
 await page.locator('input[aria-label="Import private metadata snapshot"]').setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
 await page.getByRole("button",{name:"Explore collection",exact:true}).click();
 const thread=page.locator('.graph-node[aria-label="Private folder: Private fixture thread"]');await thread.waitFor();
 await page.getByRole("button",{name:"Fit",exact:true}).click();await thread.locator("circle").nth(1).click();
 await page.locator("#details").getByRole("button",{name:"Drill into folder",exact:true}).click();
 const msg=page.locator('.graph-node[aria-label="Private account resource: Private fixture message"]');await msg.waitFor();
 await page.getByRole("button",{name:"Fit",exact:true}).click();await msg.locator("circle").nth(1).click();
 assert.equal(await page.locator("#details").getByRole("button",{name:"Discover related knowledge",exact:true}).count(),0);
 assert.equal(await page.locator("#details").getByRole("button",{name:"Pin",exact:true}).count(),0);
 await page.getByRole("button",{name:"Open details",exact:true}).click();
 assert.ok((await page.locator("#content").innerText()).includes("fixture sender"));
 assert.equal(await page.evaluate(()=>window.__mailExecuted),undefined);
 assert.ok(!(await page.evaluate(()=>JSON.stringify(history.state))).includes("fixture sender"));
 assert.ok(!page.url().includes("Private"));
 await page.getByRole("button",{name:"Local files",exact:true}).first().click();
 await page.getByRole("button",{name:"Remove collection",exact:true}).click();
 assert.equal(await page.getByRole("button",{name:"Explore collection",exact:true}).count(),0);
 assert.deepEqual(remote,[]);
 console.log("Private connector snapshot browser qualification passed");
}finally{await browser?.close();server.kill()}
