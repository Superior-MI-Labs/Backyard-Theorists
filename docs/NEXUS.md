# Nexus-first application

## Release scope

The published version records and assets remain authoritative. The neurological application shell is a static client: Explorer, graph workspace, contextual inspector, list/detail/compare views, integrated material preview and local research notes. Existing #work/<version-id>, #library, #codex, #nexus, #authors, #submit and #policy routes resolve in the shell. New node routes use #node/<encoded-id>. Focus links use #nexus/<encoded-id>. Browser history stores visible neighborhood, filters, selection, view and camera; personal notes and pins are stored separately in local browser storage and can be exported. A local note is never a public publication.

## Graph contract

The single graph projection is site/graph.mjs. Stable IDs: work:<work_id>, version ID, version-id#local-id, author:<author-id>, key:<concept-key>, asset:<version-id>:<file>. Work labels use a common title prefix where the version titles share it; otherwise use the current title. Version labels and source text remain untouched. Graph indexes are derived in a linear pass, with incoming/outgoing adjacency and a search text index. No duplicate canonical relationship database. Every membership edge links a definition to a discovery key, not another definition. Explicit links retain source, attribution and status. Structural, discovered and explicit edges are distinct; arrow direction follows the stored relation, and shared keys have dotted lines without arrows. Proposed/disputed explicit links are dashed. No status is promoted by traversal.

All views use the same graph projection. Neighborhoods are bounded to 100 nodes; full text search scans the lightweight indexed metadata, not source documents. Focus/expand, historical scope, category/type filters, origin filter, lenses and isolate are UI query parameters. Pathfinder traverses indexed links, and is not an evidence inference engine. The initial renderer uses stable radial rings rather than a continuous force simulation. Images, PDF iframe, inert Markdown/text and bounded CSV previews load only when needed. No active markup is interpreted. The PDF browser viewer is optional with an original-file fallback.

## Next contracts (not implemented)

- Author-supplied profiles: stable author ID, explicitly approved public bio, public links and declared interests. Keep independent of historic author credits. No inferred biography or private contact publication.
- References: canonical cited source IDs, normalized identifiers (DOI, URL, source edition), attribution, license, retrieval date, explicit locators (page/section, image region, timestamp, dataset variable). External links are references, not permission to redistribute. Only safe http/https links, reviewed embeds, inert extraction. Do not fetch arbitrary URLs from the browser or execute submitted files.
- Knowledge Foundation: use versioned publications and claims rather than a second theory database. Add a reviewed collection classification and source-backed assessments scoped to precise claim IDs. Keep kind, domain, evidence type, assessment, review status, assumptions, uncertainty, source and assessor separate. Curated reference content must be approved and cited before publishing. Never promote a hypothesis through proximity or a whole-publication credibility score.
- Semantic discovery: versioned embeddings for changed nodes only; query candidate neighborhoods with bounded retrieval and explicit attribution. Model or content hash invalidates only affected representations. Suggested links do not become evidence. Current site only has structural and explicit relations plus shared-key discovery.
- Research workspaces: import/export format validation, multiple projects, private proposed edges, comparison selection, richer saved navigation. Current local single workspace is not encrypted, synced or a secure store.
- Scalability: measure catalog load, search latency and rendering. Partition derived indexes by work/key only when measured. Avoid full-graph force simulation or all-pairs relationships. API/agent traversal and unattended AI intake require separate infrastructure and explicit safety/rights contracts.

## Verification

Run python -m unittest discover -s tests, python pipeline/build.py, node --test tests/graph.test.mjs, and node --check site/app.mjs / site/graph.mjs. Browser smoke uses Playwright with the runner's installed Chrome and a local HTTP server; CI blocks Pages deployment on failures. The tests exercise genuine URRT history, stable endpoints, new shared-key membership, original assets, navigation, comparison, search, private notes and mobile layout. Screenshots are CI artifacts only, not public catalog content.
