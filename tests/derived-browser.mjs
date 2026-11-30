import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:8773/";
const server=spawn("python3",["-m","http.server","8773","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage(),remote=[];await page.route("**/*",route=>{if(!route.request().url().startsWith(origin)){remote.push(route.request().url());return route.abort()}return route.continue()});
 await page.goto(origin+"#local");
 const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0uUAAAAASUVORK5CYII=","base64");
 await page.locator('input[aria-label="Select local files"]').setInputFiles({name:"PRIVATE_SCAN.png",mimeType:"image/png",buffer:png});
 await page.getByRole("button",{name:"Explore collection",exact:true}).click();
 await page.locator('.graph-node[aria-label="Private file: PRIVATE_SCAN.png"]').locator("circle").nth(1).click();
 await page.getByRole("button",{name:"Open details",exact:true}).click();
 const input=page.locator('#content input[aria-label="Attach derived content package"]');
 const p={format:"nexus-derived-content-v1",kind:"ocr",engine:"tesseract",source:{sha256:createHash("sha256").update(png).digest("hex"),bytes:png.length},partial:false,data:[{page:1,text:"PRIVATE_OCR_FIXTURE"}]};
 await input.setInputFiles({name:"derived.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({...p,source:{...p.source,sha256:"a".repeat(64)}}))});
 await page.getByText("Derived content source hash does not match the selected file",{exact:true}).waitFor();
 await input.setInputFiles({name:"derived.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(p))});
 await page.getByText(/1 unreviewed derived sections attached/).waitFor();
 await page.locator("#content").getByRole("button",{name:"Explore document sections",exact:true}).click();
 const section=page.locator('.graph-node[aria-label^="Private section: OCR page 1"]');await section.waitFor();
 await page.getByRole("button",{name:"Fit",exact:true}).click();await section.locator("circle").nth(1).click();
 await page.getByRole("button",{name:"Open details",exact:true}).click();
 assert.ok((await page.locator("#content").innerText()).includes("PRIVATE_OCR_FIXTURE"));
 assert.ok((await page.locator("#content").innerText()).includes("Unreviewed tesseract"));
 assert.ok(!(await page.evaluate(()=>JSON.stringify(localStorage))).includes("PRIVATE_OCR_FIXTURE"));
 assert.deepEqual(remote,[]);
 console.log("Derived content browser qualification passed: exact source hash, OCR page nodes and session privacy");
}finally{await browser?.close();server.kill()}
