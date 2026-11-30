// Optional local stdio MCP transport. Reads ONLY the generated public catalog.
import {readFileSync} from "node:fs";
import {McpServer} from "@modelcontextprotocol/server";
import {serveStdio} from "@modelcontextprotocol/server/stdio";
import {z} from "zod";
import {makeGraph} from "../site/graph.mjs";
import {createCommands,commandTools,COMMAND_VERSION} from "../site/commands.mjs";
const data=JSON.parse(readFileSync(new URL("../dist/catalog.json",import.meta.url),"utf8"));
function createServer(){
 const server=new McpServer({name:"nexus-public",version:COMMAND_VERSION}),commands=createCommands(makeGraph(data));
 for(const {function:tool} of commandTools()){
  const shape=Object.fromEntries(Object.entries(tool.parameters.properties).map(([name,schema])=>[name,z.string().min(schema.minLength).max(schema.maxLength).describe(schema.description)]));
  server.registerTool(tool.name,{description:tool.description,inputSchema:z.object(shape).strict()},async args=>{
   try{return {content:[{type:"text",text:JSON.stringify(commands.execute(tool.name,args))}]}}
   catch{return {isError:true,content:[{type:"text",text:"Invalid or unavailable public resource"}]}}
  });
 }
 return server;
}
serveStdio(createServer,{onerror:()=>console.error("Nexus MCP transport error")});
