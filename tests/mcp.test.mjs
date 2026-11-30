import test from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createInterface} from "node:readline";
import {fileURLToPath} from "node:url";
import {commandTools} from "../site/commands.mjs";
test("MCP stdio exposes only shared public read commands", {timeout:30000}, async()=>{
 const child=spawn(process.execPath,[fileURLToPath(new URL("../runtime/mcp.mjs",import.meta.url))],{stdio:["pipe","pipe","pipe"]});
 const rl=createInterface({input:child.stdout}),pending=new Map();let sequence=0,stderr="";
 child.stderr.on("data",b=>stderr+=String(b).slice(0,2000));
 rl.on("line",line=>{let v;try{v=JSON.parse(line)}catch{return}const fn=pending.get(v.id);if(fn){pending.delete(v.id);fn(v)}});
 function call(method,params={}){
  const id=++sequence;
  return new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>{pending.delete(id);reject(Error("MCP timeout: "+method+" "+stderr.slice(0,1000)))},7000);
   pending.set(id,v=>{clearTimeout(timeout);resolve(v)});
   child.stdin.write(JSON.stringify({jsonrpc:"2.0",id,method,params})+"\n");
  });
 }
 try{
  const init=await call("initialize",{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"nexus-fixture",version:"1.0"}});
  assert.equal(init.result.serverInfo.name,"nexus-public");
  child.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");
  const list=await call("tools/list");
  assert.deepEqual(list.result.tools.map(v=>v.name).sort(),["nexus_compare","nexus_connections","nexus_inspect","nexus_search"]);
  for(const {function:tool} of commandTools()){const actual=list.result.tools.find(t=>t.name===tool.name).inputSchema;assert.equal(actual.additionalProperties,false);assert.deepEqual(actual.required.slice().sort(),tool.parameters.required.slice().sort());for(const [key,s] of Object.entries(tool.parameters.properties)){assert.equal(actual.properties[key].minLength,s.minLength);assert.equal(actual.properties[key].maxLength,s.maxLength)}}
  const long=await call("tools/call",{name:"nexus_search",arguments:{query:"x".repeat(121)}});assert.ok(long.result?.isError||long.error);
  const inspect=await call("tools/call",{name:"nexus_inspect",arguments:{id:"foundation-particle-masses-2022#mass-ratio-value"}});
  const node=JSON.parse(inspect.result.content[0].text).node;assert.equal(node.assessment.assessment,"reference-value");assert.ok(node.capabilities.includes("inspect"));
  const forbidden=await call("tools/call",{name:"nexus_inspect",arguments:{id:"local:12345678-1234-4234-8234-123456789abc:1"}});
  assert.ok(forbidden.result?.isError||forbidden.error);
  const extra=await call("tools/call",{name:"nexus_search",arguments:{query:"coherence",includePrivate:true}});
  assert.ok(extra.result?.isError||extra.error);
 }finally{child.stdin.end();rl.close();child.kill()}
});
