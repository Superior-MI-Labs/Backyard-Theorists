# Canonical record contract

Place record.json under knowledge/publications/<id>/ with listed files in assets/. Example shape (fictional; never publish as real):

```json
{
 "id":"example-v1","work_id":"example","version":"1.0","supersedes":null,
 "title":"Example theory","authors":[{"id":"example-author","name":"Example Author"}],
 "category":"Science","summary":"An illustrative hypothesis.","published":"2026-01-01",
 "license":"All rights reserved",
 "concepts":[{"id":"field","key":"physics:field","term":"Field","definition":"Author-specific meaning","source":"p. 1"}],
 "claims":[{"id":"claim-1","text":"An assertion","source":"p. 2","kind":"hypothesis"}],
 "relations":[],"assets":[]
}
```

Categories: Science, Mathematics, Philosophy, Engineering, Technology, Movies & TV, Games, Fiction & Lore, Society, Other.
Claims: hypothesis, observation, interpretation, mathematical, fictional, other. A claim kind is not a truth rating.
Relations: {from: "example-v1#field", target: "another-v1#term", type: "related", source: "specific locator or evidence", attribution: "author or labeled AI/editor", status: "proposed"}. Types: supports, contradicts, extends, references, potential-equivalence, depends-on, related. Status: proposed, reviewed, disputed.
Assets: {file: "paper.pdf", label: "Original paper", rights: "Author-approved; all rights reserved"}.
A revision uses new id, same work_id, new version label, supersedes prior id. Keep old record untouched. Concept keys are discoverability labels only. Attribution and source on each item required; for extracted paraphrases explicitly label AI-assisted extraction in source. No private metadata.

## Optional provenance extension (backward compatible)
A record may additionally contain collection ("submission" default or "foundation"), citations and assessments. Each citation is {target:"version-id#local-id",source_id:"source-slug",locator:"precise location"}; target can also be the version ID. Sources are JSON files in knowledge/sources/<id>.json with id, title, credit, url (http/https, no credentials), edition, accessed (ISO date), rights and kind. URL+edition must be unique. Citation targets are local to the version; sources are shared. Assessments are {target:"version-id#claim-id",evidence_kind,assessment,scope,uncertainty,attribution,review}. Assessments require a citation, are unique per claim and never inherited. Foundation records require every definition cited and every claim assessed. See pipeline/build.py for allowed enumerations. "source-checked" indicates editorial verification of a reference, not independent replication. "constrains" is an explicit directional relationship; it describes a requirement or limitation and does not imply support. Older records remain valid without these fields. New external references are links only; no unauthorized reproduction.
