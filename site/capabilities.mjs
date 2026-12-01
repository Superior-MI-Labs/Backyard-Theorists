// Capability decisions are local policy, not provider-supplied executable instructions.
import {resourceViewer} from "./resources.mjs";
import {providerOperations} from "./providers.mjs";
export function resourceCapabilities(node){
 const caps=new Set(["inspect","focus","expand","drilldown"]);
 if(!node)return new Set();
 if(node.local){
  if(node.type==="local-file")caps.add("download");
  if(resourceViewer(node))caps.add("preview");
  return caps;
 }
 if(node.external){
  caps.add("open-source");
  if(providerOperations(node.provider).includes("retrieve"))caps.add("retrieve");
  caps.add("collect-citation");
 }
 if(node.type==="source"){caps.add("open-source");caps.add("collect-citation")}
 if(node.record)caps.add("collect-citation");
 if(node.visibility==="session-private")return new Set(["inspect","focus","expand","drilldown"]);
 if(resourceViewer(node))caps.add("preview");
 caps.add("discover");caps.add("pin");caps.add("share");caps.add("investigate");
 return caps;
}
export const can=(node,cap)=>resourceCapabilities(node).has(cap);

// One allowlist for human navigation and reviewed AI proposals. These are local view operations, not provider actions.
export const NAVIGATION=Object.freeze({
 focus:"Approve graph focus",
 expand:"Approve relationship expansion",
 inspect:"Approve resource inspection",
 drilldown:"Approve resource drilldown"
});
export const canNavigate=(node,kind)=>Object.hasOwn(NAVIGATION,kind)&&can(node,kind);
