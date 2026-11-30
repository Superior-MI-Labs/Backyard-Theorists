import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:8771/";
const server=spawn("python3",["-m","http.server","8771","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage(),unexpected=[],requests=[],embeds=[];
 await page.route("**/*",route=>{
  const u=route.request().url();if(u.startsWith(origin))return route.continue();
  if(u==="http://127.0.0.1:11434/api/tags")return route.fulfill({json:{models:[{name:"fixture-embed:latest",digest:"a".repeat(64)}]},headers:{"access-control-allow-origin":new URL(origin).origin}});
  if(u==="http://127.0.0.1:11434/api/embed"){const body=route.request().postDataJSON();embeds.push(body);return route.fulfill({json:{embeddings:body.input.map(s=>/mass/i.test(s)?[1,0]:[0,1])},headers:{"access-control-allow-origin":new URL(origin).origin}})}
  if(u!=="http://127.0.0.1:11434/api/chat"){unexpected.push(u);return route.abort()}
  const data=route.request().postDataJSON();requests.push(data);
  const step=requests.length,a="foundation-particle-masses-2022#mass-ratio-value",b="urrt-archive-06#conjugation-no-go";
  const call=step===1?{name:"nexus_inspect",arguments:{id:a}}:step===2?{name:"nexus_inspect",arguments:{id:b}}:step===3?{name:"nexus_propose_relationship",arguments:{from:a,to:b,predicate:"Research question",reason:"Fixture draft for human review.",citations:[a,b]}}:{name:"nexus_finish",arguments:{finding:"Fixture finding based on an inspected reference value.",citations:[a,b]}};
  return route.fulfill({json:{message:{role:"assistant",tool_calls:[{function:call}]},done:true},headers:{"access-control-allow-origin":new URL(origin).origin}});
 });
 await page.goto(origin+"#local");
 await page.locator('input[aria-label="Select local files"]').setInputFiles({name:"PRIVATE_FIXTURE.txt",mimeType:"text/plain",buffer:Buffer.from("PRIVATE_BODY")});
 await page.getByRole("button",{name:"Explore collection",exact:true}).waitFor();
 await page.getByRole("button",{name:"Investigations",exact:true}).first().click();
 await page.getByRole("textbox",{name:"Investigation question"}).fill("coherence");
 await page.getByRole("button",{name:"Start investigation",exact:true}).click();
 await page.getByText("Unreviewed finding",{exact:true}).waitFor();
 assert.equal(requests.length,0);
 assert.ok((await page.locator("#content").innerText()).includes("nexus_inspect"));
 await page.getByRole("button",{name:"Accept finding into workspace",exact:true}).click();
 const savedFinding=await page.evaluate(()=>JSON.parse(localStorage.getItem("backyard-nexus-workspace-v1")).findings[0]);
 assert.equal(savedFinding.status,"unreviewed");assert.ok(savedFinding.sources.length);
 await page.getByRole("button",{name:"Explore investigation graph",exact:true}).click();await page.locator(".graph-node").first().waitFor();
 await page.getByRole("button",{name:"Investigations",exact:true}).first().click();
 await page.getByRole("combobox",{name:"Investigation model"}).selectOption("ollama");
 await page.getByRole("textbox",{name:"Ollama model tag"}).fill("fixture-model");
 await page.getByRole("textbox",{name:"Investigation question"}).fill("Public particle mass reference");
 page.once("dialog",d=>d.accept());
 await page.getByRole("button",{name:"Start investigation",exact:true}).click();
 await page.getByText("Fixture finding based on an inspected reference value.",{exact:true}).waitFor();
 assert.equal(requests.length,4);assert.ok(requests[0].tools.some(t=>t.function.name==="nexus_inspect"));
 assert.ok(!requests[0].tools.some(t=>t.function.name==="nexus_discover"));
 const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("backyard-nexus-workspace-v1")));
 assert.equal((await stored()).relations.length,0);
 await page.getByRole("button",{name:"Accept relationship draft",exact:true}).click();
 const saved=(await stored()).relations[0];assert.equal(saved.evidence.length,2);assert.match(saved.attribution,/AI proposal/);
 assert.ok(requests[1].messages.some(m=>m.role==="tool"&&m.content.includes("reference-value")));
 assert.ok(!JSON.stringify(requests).includes("PRIVATE_FIXTURE"));assert.ok(!JSON.stringify(requests).includes("PRIVATE_BODY"));
 await page.getByRole("textbox",{name:"Embedding model tag"}).fill("fixture-embed");
 page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Update semantic index",exact:true}).click();
 await page.getByText(/new or changed vectors\./).waitFor();assert.ok(embeds.length>0);
 const count=embeds.length;await page.getByRole("textbox",{name:"Semantic query"}).fill("particle mass");
 page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Semantic search",exact:true}).click();
 await page.getByText(/Cosine similarity /).first().waitFor();assert.equal(embeds.length,count+1);
 assert.ok(!JSON.stringify(embeds).includes("PRIVATE_FIXTURE"));assert.ok(!JSON.stringify(embeds).includes("PRIVATE_BODY"));
 await page.getByRole("button",{name:"Explore semantic candidates",exact:true}).click();await page.locator(".graph-node").first().waitFor();
 await page.reload();await page.getByRole("button",{name:"Research workspace",exact:true}).first().click();
 await page.getByRole("heading",{name:"Accepted investigation findings",exact:true}).waitFor();assert.ok((await page.locator("#content").innerText()).includes(savedFinding.finding));assert.deepEqual(unexpected,[]);
 console.log("Investigation qualification passed: public-only commands, deterministic exploration, mocked Ollama tool calls, explicit acceptance");
}finally{await browser?.close();server.kill()}
