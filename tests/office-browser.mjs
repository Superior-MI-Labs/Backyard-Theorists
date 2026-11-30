import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import {fixtureZip,docxFixture} from "./office-fixtures.mjs";
const origin="http://127.0.0.1:8768/";
const server=spawn("python3",["-m","http.server","8768","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage(),remote=[];await page.route("**/*",route=>{if(!route.request().url().startsWith(origin)){remote.push(route.request().url());return route.abort()}return route.continue()});
 await page.goto(origin+"#local");
 const pptx=fixtureZip({"ppt/slides/slide2.xml":'<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:p><a:r><a:t>Second fixture slide</a:t></a:r></a:p></p:sld>',"ppt/slides/slide1.xml":'<a:p xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:r><a:t>First fixture slide</a:t></a:r></a:p>'});
 const odt=fixtureZip({"content.xml":'<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><text:h>ODT fixture</text:h><text:p>Local text</text:p></office:document-content>'});
 const dtd=fixtureZip({"word/document.xml":'<!DOCTYPE x [<!ENTITY ext SYSTEM "https://invalid.example/entity">]><x>&ext;</x>'});
 const results=await page.evaluate(async inputs=>{
  const {extractContent}=await import("./content.mjs");
  const out=[];
  for(const [name,bytes] of inputs){
   try{out.push(await extractContent(new Blob([new Uint8Array(bytes)]),{type:"local-file",label:name,format:"Document"}))}
   catch(e){out.push({error:e.message})}
  }return out
 },[["fixture.docx",[...docxFixture]],["fixture.pptx",[...pptx]],["fixture.odt",[...odt]],["bad.docx",[...dtd]]]);
 assert.ok(results[0].sections[0].text.includes("Quantum coherence"));assert.equal(results[0].sections[0].part,"word/document.xml");
 assert.ok(!JSON.stringify(results[0]).includes("invalid.example"));assert.equal(results[1].sections[0].part,"ppt/slides/slide1.xml");assert.equal(results[1].sections[1].part,"ppt/slides/slide2.xml");
 assert.ok(results[2].sections[0].text.includes("ODT fixture"));assert.match(results[3].error,/entities/);
 // Real interface: remembered reference persists, but bytes and file names do not.
 const pick=page.locator('input[aria-label="Remember local file reference"]');
 await pick.setInputFiles({name:"private-fixture.docx",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",buffer:docxFixture});
 await page.getByRole("button",{name:"Explore collection",exact:true}).waitFor();
 const persisted=await page.evaluate(async()=>{const {listReferences}=await import("./file-references.mjs");return listReferences()});
 assert.equal(persisted.length,1);assert.deepEqual(Object.keys(persisted[0]).sort(),["digest","id","size"]);
 await page.getByRole("button",{name:"Explore collection",exact:true}).click();
 const node=page.locator('.graph-node[aria-label="Private file: private-fixture.docx"]');
 await node.waitFor();const stableId=await node.getAttribute("data-node");await node.locator("circle").nth(1).click();
 await page.getByRole("button",{name:"Open details",exact:true}).click();await page.getByRole("button",{name:"Index Office text",exact:true}).click();
 await page.getByRole("button",{name:"Explore document sections",exact:true}).click();await page.locator('.graph-node[aria-label^="Private section:"]').first().waitFor();
 await page.goto(origin+"#local");await page.reload();
 const restore=page.locator('input[aria-label="Restore remembered reference 1"]');await restore.waitFor({state:"attached"});
 assert.equal(await page.getByRole("button",{name:"Explore collection",exact:true}).count(),0);
 await restore.setInputFiles({name:"private-fixture.docx",mimeType:"application/octet-stream",buffer:Buffer.from("different version")});
 await page.getByText("Selected file does not match the saved version.",{exact:false}).waitFor();
 assert.equal(await page.getByRole("button",{name:"Explore collection",exact:true}).count(),0);
 await restore.setInputFiles({name:"private-fixture.docx",mimeType:"application/octet-stream",buffer:docxFixture});
 await page.getByRole("button",{name:"Explore collection",exact:true}).click();await node.waitFor();assert.equal(await node.getAttribute("data-node"),stableId);
 await page.getByRole("button",{name:"Local files",exact:true}).first().click();
 await page.getByRole("button",{name:"Forget reference",exact:true}).click();await page.getByText("No remembered references.",{exact:true}).waitFor();
 assert.equal(await page.getByRole("button",{name:"Explore collection",exact:true}).count(),0);
 assert.deepEqual(remote,[]);
 console.log("Office and remembered reference qualification passed: three formats, malformed XML rejection, exact re-selection and removal, no external requests");
}finally{await browser?.close();server.kill()}
