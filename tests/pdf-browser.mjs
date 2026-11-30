// Synthetic ASCII PDF fixture: no user files or external service.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
const objects=[
 "<< /Type /Catalog /Pages 2 0 R >>",
 "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
 "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
 "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
];
const stream="BT /F1 12 Tf 72 720 Td (Quantum coherence fixture) Tj ET\n";
objects.push("<< /Length "+stream.length+" >>\nstream\n"+stream+"endstream");
let pdf="%PDF-1.4\n",offsets=[0];
for(const [i,v] of objects.entries()){offsets.push(pdf.length);pdf+=(i+1)+" 0 obj\n"+v+"\nendobj\n"}
const xref=pdf.length;pdf+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(x=>String(x).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
const origin="http://127.0.0.1:8767/";
const server=spawn("python3",["-m","http.server","8767","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage(),remote=[];await page.route("**/*",route=>{if(!route.request().url().startsWith(origin)){remote.push(route.request().url());return route.abort()}return route.continue()});
 await page.goto(origin);
 const result=await page.evaluate(async pdf=>{
  const {extractContent}=await import("./content.mjs");
  const file=new Blob([pdf],{type:"application/pdf"});
  return extractContent(file,{type:"local-file",format:"PDF",mime:"application/pdf"})
 },pdf);
 assert.equal(result.pages,1);assert.equal(result.sections[0].page,1);assert.ok(result.sections[0].text.includes("Quantum coherence fixture"));assert.equal(result.truncated,false);assert.deepEqual(remote,[]);
 console.log("PDF extraction passed: page-scoped text, no external requests");
}finally{await browser?.close();server.kill()}
