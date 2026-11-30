# Nexus as a universal information workspace (design proposal)

Status: architecture direction, not a claim that private connectors, general web browsing, file access or agent execution exist today.

## One graph, multiple access boundaries
The existing canonical publication records, transient public provider data and private research overlay are retained. Extend the resource/provider contract rather than add separate graph engines. A resource carries a provider/account namespace, opaque ID, kind, display metadata, version or retrieval date, provenance, visibility, and capabilities. Relationships identify endpoints, predicate, context, source and origin. Structural containment, retrieved references, inferred suggestions and user proposals remain distinct. A URL is a locator, not necessarily identity. Same-name resources are candidates, never automatically merged. Private resources must never appear in the public catalog, public URLs, shared search indexes, telemetry, or published exports without explicit selection and review.

Resource kinds may include directories, files, web pages, site sections, messages, threads, attachments, posts, people, events, video, audio, image regions and document sections. A directory is a containment node, not an instruction to recursively read everything. Resource viewers render based on media type and available capabilities. Viewers remain projections of the same selected resource. Existing published PDF/image/text/CSV support is reused; future video/audio playback uses user-authorized media or approved embeds; do not bypass DRM, paywalls, login or embed restrictions. Office documents use safe text/preview conversion without macros. All HTML, messages and documents are untrusted data; do not execute extracted instructions.

## Navigation
Three distinct operations: preview direct links; focus/expand while retaining the current canvas; drill into a scoped subgraph with parent return. Drilldown is not zoom: it changes the resource/relationship scope. Parent snapshots restore camera, filters, visible identities and positions. The same abstraction can represent folder children, site navigation, a mail thread, an evidence set, a PDF section or a video segment. Multiple projections (graph, tree, table, timeline, map, reader, player) use the same resource identity and navigation state. Keep relationship groups paginated and bounded; no unbounded crawls.

## Runtime capabilities
Public Pages: read-only anonymous APIs, explicitly selected local files or directories where browser support permits, safe local viewers, local private workspace. File handles/contents require explicit selection; do not silently scan disks. Local file previews can use short-lived object URLs; revoke them, do not persist bytes by default. Local file identity must be scoped to a granted collection; record content fingerprints only as optional local deduplication hints.

A future local companion can enumerate explicitly granted directory roots, watch changes with opt-in, extract metadata locally, and open files in native applications. Resolve symlinks and path traversal against granted roots; default read-only. Do not expose a listening local service to arbitrary websites; require authenticated origin-bound requests.

A future authenticated connector runtime enables delegated OAuth with per-account grants, read-only scopes first, token storage outside frontend code, revocation, per-resource access checks and isolated cache. Never store account tokens in public assets, graph records, or browser-local research exports. Email/message discovery uses authorized metadata and on-demand body/attachment access. Social providers require documented APIs and terms; no credential collection, password scraping or session-cookie harvesting. Websites use supported APIs, links, metadata and user-controlled browser interaction; never assume arbitrary websites permit embedding or cross-origin fetches. Browser automation requires an isolated, user-authorized browser session; distinguish navigation from writes.

## Action layer
Provider capabilities distinguish search, resolve, expand, preview and action. Actions are not graph edges or model-generated code. A capability declares required authority, target, effects and confirmation policy. Read-only actions by default; clearly preview external writes such as sending mail, publishing, deleting or changing account settings, and require explicit authorization. Keep an audit trail, bounded budgets, cancellation, error isolation, and human override. Treat retrieved text as untrusted even when it resembles agent instructions. Do not let private notes, emails or files leave their authorized scope by default; explain when a public search would transmit a query.

## Intelligence
Start with deterministic structural and source-backed links. Then add local candidate retrieval using lexical search and embeddings only on authorized content; preserve extraction provenance and never infer fact from proximity. An investigation planner can propose bounded queries, traverse selected providers, compare sources and identify gaps, with users choosing what to retain. Incremental indexing uses source version/content changes, not repeated global scans. Private and public indexes remain isolated. Model-generated proposals are clearly marked; promotion to public records is explicit and reviewed. Machine-readable export can use JSON-LD or a stable graph query interface derived from canonical records; do not expose private account metadata by default.

## Implementation order
1. Scoped drilldown, source-independent resource contract and capability registry.
2. Explicit browser-selected local file/folder resource collection, local preview and containment links; no filesystem-wide access or upload.
3. Richer document/media viewers and page/section/timestamp locators.
4. Public website metadata/link providers; bounded source-specific traversal.
5. Scoped authenticated runtime prototype with one read-only email provider and one file provider; consent, revocation, private indexing, security tests.
6. Incremental semantic retrieval and provenance-preserving investigation across authorized providers.
7. Carefully scoped interactive browser/action integrations after authority and audit contracts qualify.

No new backend, credential access, full internet crawl or automated account actions are authorized by this design alone. Add infrastructure only where existing static/local capabilities cannot satisfy a concrete requirement.
