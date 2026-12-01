# Nexus development roadmap

Capability milestones, not deadlines. Development may overlap where foundations are shared. Do not equate merge with live deployment or mocked qualification with real account/runtime qualification.

| Phase | Objective | Review gate |
| --- | --- | --- |
| 1 — Information foundation | Stable resource identity, graph, provenance, discovery, indexing, research continuity | Initial implementation |
| 2 — Interactive presentation | Shared viewers, adaptive thumbnails, previews, spatial keyboard navigation | A: verify deployed graph, media/text previews and interaction usability |
| 3 — Unified interaction | Typed operation contracts, graph operation representations, explicit arguments and results, shared human/AI operations | B: one complete search-to-result-to-inspection flow from the graph; keyboard and pointer; no automatic external requests |
| 4 — Integrated intelligence | Contextual assistance, evidence-linked cross-resource reasoning, reviewable operations | C: investigate a selected resource, retain a sourced result and review a proposed action without leaving the workflow unnecessarily |
| 5 — Universal connectivity | More public resource adapters, supported media, explicit browser and authorized account integration | Review actual provider compatibility and resource identity; distinguish links from retrieved content |
| 6 — External agent access | Authorized live workspace sessions, scoped API/MCP adapters, optional extension | D: independently authenticated client, scoped read/action, cancellation and revocation tests |
| 7 — Desktop and local workspace | Evaluate desktop packaging and native runtime capabilities after requirements are validated | Review platform isolation, packaging, user consent and real local runtime qualification |
| 8 — Intelligent workflows | Composable operations, reusable investigations, connected applications and automation | E: end-to-end workflow with explicit authority, provenance, failure recovery and persistence boundaries |

Initial phases 1–2 are implemented in main through PR #33. Production deployment and operator-specific integrations remain independently verifiable gates.

## Engineering boundaries

- One resource identity, graph, viewer policy and typed operation contract; no separate domain models for each client.
- Operations are distinct from resources. Parameter controls and results may be projected into the graph, but are not arbitrary executable scripts.
- Public/private scope, caller authorization, explicit network access, cancellation and bounded execution remain mandatory.
- Batch related changes, require full qualification and review deployed behavior at milestones. Avoid new dependencies and parallel subsystems unless demonstrated necessary.

Phase 3 increment: a graph-local public discovery operation surface shares the existing discovery form, state and candidate retrieval with the dedicated discovery view. It is not yet a spatial operation node or connected result collection. User submission and candidate ingestion remain explicit. Cancellation discards late results; an already issued provider request may still complete.

Phase 3 increment: explicitly adopt a bounded search result collection into the graph. The original resource identities are reused; a session-only spatial operation marker and visually distinct membership lines represent the executed search, not evidence. Reopening its controls restores parameters without a network request. Collection metadata is bounded to eight session snapshots and omitted from saved canvases. Remaining: more general operation descriptor/presentation, lifecycle coverage, full usability review.

Phase 3 increment: a second operation (compare two selected public resources) validates the shared spatial marker, membership projection, bounded session snapshots and operation surface. Comparison runs the existing public command locally, not a new inference engine. Shift+Space provides keyboard multi-selection. Remaining: lifecycle failure/cancellation qualification and user review; private comparison and persistent/composable operations remain future work.

## Review B and transition to Phase 4
Operator reported successful manual testing of the previously released graph/search/preview/navigation checklist and accepted the interaction experience for continued development (2026-11-30). PR #37 subsequently passed its complete automated qualification and was merged. This is acceptance of the tested interface, not independent confirmation of every deployed revision. The remaining Phase 3 lifecycle regression is covered by this increment: leaving discovery cancels presentation of late results; provider failures allow retry. Phase 4 begins with a graph-local contextual investigation panel reusing the existing investigation state, runner, consent, trace, sourced finding and approval controls. Review C requires a complete contextual investigation and reviewed action/finding flow; actual hosted/local model qualification remains separate.

Phase 4 increment: explicit one-to-four public resource context for the existing investigation runner, adapters and graph panel. Shared inspection and comparison operations provide bounded comparative context; no automatic whole-canvas or private-resource disclosure. Remaining: contextual result projection, source freshness and reviewable follow-up actions, end-to-end Review C and operator qualification of actual models.

Phase 4 increment: qualified multi-resource investigations are followed by a session-only finding/source graph projection and exact indexed-source checks before retaining new findings. Remaining: qualify this increment, extend reviewable follow-up and continuity where needed, then Review C. Remote freshness and real model qualification remain separate.

Phase 4 review candidate: extend retained finding projection and explicit linked follow-ups to the graph, reuse continuation controls, and enforce draft-time source consistency when accepting relationship proposals. Review C: run a contextual investigation, retain and reopen its finding, start a linked follow-up, and review a proposed navigation/relationship action. Qualification and actual deployment verification remain prerequisites; live model integrations still require operator testing.

## Phase 5 — Unified resource exploration

Review C candidate #41 passed its complete PR qualification and merged. Actual live model and operator review remain separate. Public MCP parity #42 qualified all four read-only commands against the canonical graph. Direct resource locator batch #43 qualified and merged exact GitHub file/directory URLs and GBIF/Open Library resolution without changing retrieval authority. The next increment reuses the same explicit public URL form and adoption path in the graph search panel and full discovery view. Closing the panel or navigating away discards a late locator result; a provider request already sent may finish. Link-only URLs still trigger no page retrieval. No new remote browser capability or private data access is implied. Continue with richer source adapters and resource navigation while coordinating authenticated browser integration with the platform team.

### Contextual intelligence and platform integration sequence

Operator approved the direction after the typed resource and YouTube release (#46). Advance the existing capability and investigation systems, not a separate recommendation engine. This increment derives editable investigation questions from the current explicit public selection, resource kind and bounded indexed relationship coverage. Suggestions are not findings, not tool invocations and not automatic network requests. Single and multi-resource selection validation is shared with the existing investigation runner. The runner's model choice, provider disclosure, limits, source validation and approval gates remain unchanged; deterministic mode explores rather than generating analytical conclusions.

Next platform integration acceptance: one explicit, user-triggered selected-page/text handoff via the main Browser Extension's existing Browser Tools and Bridge Core, with app-scoped destination and session-private Nexus projection. Agree a pinned descriptor and fixture with the extension owner before implementing a live transport. No shared GitHub Pages origin as a trusted private identity; no automatic browsing capture, cookie copying, credential ingestion, browser-wide grants or hosted AI disclosure. Use the organization ADR-001 authority boundaries, and qualify local grants, cancellation, revocation and late replies. Official account connectors remain distinct from active-tab access; read-only account resource pilots follow provider policy and verified account authority. The existing loopback Gmail/Drive prototype remains a local test path, not a new platform login service. Review D and cross-app workflows depend on proven transport and owning application capabilities. Do not create a universal executor or central database of other products' state.
