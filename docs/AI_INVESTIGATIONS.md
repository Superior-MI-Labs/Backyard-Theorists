# AI-assisted investigations — architectural direction

Status: design guidance, not an implemented AI agent or a provider commitment. Continue the connector and resource roadmap first. The model is an interchangeable reasoner; Nexus owns knowledge, navigation, provenance, resource access and research proposals.

## Shared commands, not a second application
Expose the existing query/operation services through a versioned, typed command registry. Begin with search, inspect, connections, read section, compare, references, workspace and bounded discovery. Navigation/view commands emit observable UI events without simulating clicks. Proposal commands return drafts for review rather than mutate canonical records. Reuse existing graph methods, section locators, provider capabilities and research overlay; no second graph, index or hidden agent state. The command boundary must validate input/output sizes, resource IDs, visibility, actor authority, scope, cancellation and result provenance. Public and private execution contexts are distinct; a model cannot grant itself access or turn fetched text into instructions. Retrieval from external providers can transmit query terms, so private-derived queries require explicit approval. Do not send private content to a hosted model without specific consent.

## Model-neutral orchestration
One session runner with bounded steps, token/request/time budgets, cancellation, visible trace, source locators, structured results, error isolation and user override. Observer, assistant, navigator, researcher, collaborator, reviewer and curator are policy presets, not distinct agents. Start with read-only public operations and deterministic test models; then qualify a local tool-calling model (e.g. Ollama) and optional hosted models only after checking current terms, capabilities, privacy and quota. No assumption of free unlimited inference or that any model supports tools. Local model runtime must use an authenticated or otherwise explicitly trusted isolated transport, not expose local files to arbitrary origins. Keep prompts, tool outputs and retrieved data distinguishable; final findings cite actual inspected sources, show uncertainty and conflicting evidence, and require explicit acceptance of proposals. Human users can follow the research trail without losing their current canvas; allow pause/cancel and optional follow-agent view. Do not make model-generated notes, hypotheses or relationships public automatically.

## MCP and interoperability
After the internal command contract qualifies, expose a thin MCP adapter for external AI clients and evaluate consuming approved MCP tools as connector capabilities. No arbitrary MCP tool invocation, credential forwarding or privilege inheritance. Use explicit authorization and separate private/public scopes; external agents do not inherit browser File handles or Google sessions. MCP is an optional transport, not the domain model. Any remote connector requires authentication, least privilege and disclosure of data egress.

## Acceptance milestones
1. Shared resource commands and authority boundary, deterministic tests including malicious content and cross-scope access.
2. Model provider adapter and bounded session runner, with mock tool-call and malformed-output tests.
3. Read-only research and inspectable event trace, initially public data, then opted-in local private data with isolation.
4. Reviewable evidence-linked notes/relationships/hypotheses, without automatic truth or publication.
5. MCP exposure and bounded multi-step investigation after security qualification.

Example acceptance scenario: locate all published URRT versions, inspect version-scoped claims, compare contradictions, retrieve independent sources, propose evidence-linked candidates and return a traceable report. Do not treat agreement or lexical proximity as validation. This is a future test scenario, not an investigation result.
