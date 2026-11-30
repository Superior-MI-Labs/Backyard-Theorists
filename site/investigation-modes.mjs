// Presets for a single runner. Permissions are enforced, not merely prompt suggestions.
export const MODES=Object.freeze({
 assistant:Object.freeze({label:"Assistant",steps:6,discovery:false,proposals:false,instruction:"Answer a focused question using inspected sources."}),
 navigator:Object.freeze({label:"Navigator",steps:8,discovery:false,proposals:false,navigation:true,instruction:"Explore relevant nodes and relationships, and describe the path. You may draft local navigation operations on inspected resources for the user to approve."}),
 researcher:Object.freeze({label:"Researcher",steps:12,discovery:true,proposals:true,instruction:"Investigate the question, inspect evidence and identify gaps."}),
 reviewer:Object.freeze({label:"Reviewer",steps:12,discovery:true,proposals:false,instruction:"Challenge assumptions, distinguish conflicting evidence and identify uncertainty."}),
 collaborator:Object.freeze({label:"Collaborator",steps:12,discovery:true,proposals:true,instruction:"Develop reviewable, evidence-linked research proposals."}),
 curator:Object.freeze({label:"Curator",steps:8,discovery:false,proposals:true,instruction:"Suggest organization and relationships within the existing public graph."})
});
export function modePolicy(mode="researcher"){
 if(!Object.hasOwn(MODES,mode))throw Error("Unknown investigation mode");
 return MODES[mode]
}
