# Nexus RS1 — disposable attachment persistence experiment

Status: synthetic local qualification only. This is the first mechanism experiment under [organization ADR 002](https://github.com/Superior-MI-Labs/.github/blob/main/docs/architecture/ADR-002-federated-resource-persistence.md); not a product release, account persistence, upload feature or backend. The public catalog, existing local workspace, remembered file references, publication intake, permission model and provider contracts do not change.

## Selection and alternatives

Nexus already accepts explicitly selected local resources, separates them from published records, and distinguishes remembered file fingerprints from their original bytes. An optional saved research attachment is an understandable candidate for the first non-sensitive resource use case. The experiment simulates a single attachment in each of two fictional private workspaces. It is not authorization to make Nexus the file owner for other applications, change the public publishing workflow, persist actual local files or grant its graph access to external accounts.

- Persist browser-selected file handles or blobs in the current public site: reject for this experiment. Existing local selection and origin boundaries are deliberate; browser storage is not a managed durable file service or account authority.
- Build a general cloud storage service/gateway now: reject. Owner selection, live identity/authorization, provider terms, operating budget and recovery remain unqualified.
- Run a local isolated two-store simulation with fixed generated raster fixtures: select. Test the sequencing and failure assumptions before any real upload, integration, shared SDK or hosted service.

The test-only Python module is outside site/, runtime/, knowledge/ and the build output. It uses the standard library, a metadata SQLite database and an independent directory of bytes under a test-created temporary directory. This is a **local mechanism simulation**, not a PostgreSQL or object-store compatibility test, real authorization, filesystem service, encryption design, media security validator or provider commitment. It accepts only two fixed internally generated 1×1 PNG fixtures and two fictional scope labels. It does not accept a user file, path, credential, upload request or actual account identity. No listener, CLI, browser wiring, deployment option, shared catalog entry or AI tool.

## Evidence and properties

A reservation allocates an opaque logical file ID and exact immutable revision ID, charges pending bytes and records a scoped request ID. A second reservation with a changed intent rejects rather than silently retrying. Fixed bytes are staged separately; finalization verifies exact size and digest before publishing ready metadata. The database transaction serializes metadata/revision/quota decisions; a simulated pending byte store cannot itself authorize reads. No arbitrary content is parsed. Reads resolve scoped ready current or pinned revisions, never a storage locator, and verify bytes. Competing updates to the same base revision produce one winner and a conflict. The fixture deliberately retains pinned old revisions until explicit file deletion; it introduces no default real retention policy.

A cancellation or delete establishes denial before cleanup, retains a terminal receipt, and keeps quota reserved until the test-only cleanup reconciles removal. Deletion invalidates all recorded revisions and pending replacements in that fictional scope. Partial files have a fixed temporary name derived from their reserved revision and are recoverable or cleaned up. Simulated byte loss or integrity mismatch denies access instead of returning outdated or different bytes. Exact retries return an operation receipt, not proof that a current byte store is healthy. An already delivered byte sequence cannot be recalled retroactively. The fixture bounds its attempts, quota and file size explicitly and uses no user-derived filenames.

Run from the repository root:

~~~sh
python3 -m unittest discover -s tests -p test_attachment_store.py -v
~~~

The normal existing Python suite discovers the same tests; no new dependency or workflow. The added scenarios cover:

| Evidence | Tests |
| --- | --- |
| Lifecycle and operation identity | Pending is not readable; exact reservation/finalization retries; altered intent denied; after an abrupt separate Python process exit, recover and finalize verified staged bytes |
| Scope and consistency | Fictional workspace separation including reads, deletion and replacement; exact pin remains stable; two real competing SQLite connections choose one current revision; conflict not exposed |
| Resource stewardship | Two real competing connections respect pending quota; global quota shared only for fixture admission, no foreign content returned; quota remains charged until cleanup |
| Recovery and deletion | Cancel/reopen/delete/purge; partial staging recovered; terminal retry cannot resurrect; missing, oversize/corrupted and wrong bytes denied |
| Safety boundary | Only generated fixtures and fictional scopes admitted; no arbitrary media or runtime hookup |

Local Python 3.12 targeted qualification: 11 cases passed, including separate-process abrupt exit and competing connections; ten repeat runs also passed. The full repository/Pages qualification is separate CI evidence. Fixture assertions are not independently verified production security, filesystem crash/power-loss durability, a backup restore test, proof of cloud provider behavior or customer-facing usability.

## Limits and next owner packet

The fixture uses a single SQLite metadata authority and serializes local work; it cannot demonstrate object-store API consistency, multiple distributed workers, network failure, signed URL/revocation behavior, secure token handling, verified actor binding, media validation/moderation, real quota/billing limits, encrypted storage, backup/restore across stores, or a production deletion policy. It assumes the test-owned temporary directory is not modified by an untrusted local actor, except explicit test corruption. It does not make a ready receipt a permission, emit a public URL, or project any private node into Nexus. Deployment, authentication and provider behavior remain out of scope.

Next: assess results against the existing owned attachment use case and the organization release scope. RS2 requires an actual private file resource owner, qualified account/context and authorization, exact upload/format/retention/purge limits, an approved storage backend and cost/admission controls, provider and independent security review, and representative real two-account/recovery/UX evidence. Reuse actual domain-specific persistence qualification patterns where justified, without copying security/financial schemas. If evidence does not justify a managed Nexus attachment or another existing owner, stop and select the owning use case instead of promoting the experimental implementation. RS3–RS8 remain gated; don't broaden provider consent, create write APIs, or start general semantic indexing from these synthetic results.

### Self-assessment

- File lifecycle mechanism: 4/10 scoped prototype evidence, medium confidence; repeatable local/competing connection behavior, no actual cloud or authenticated workflow.
- Architecture/reuse: 4/10 experimental, medium confidence; no shared abstraction extracted and no actual second consumer. Preserve the existing resource and publication model.
- Performance, UX, production security/reliability and provider interoperability: not assessed; no public-facing feature, real traffic, provider calls or deployment.
- Next target: evidence of one real owner-reviewed non-sensitive workflow under qualified authorization and durable storage/restore, without introducing an unnecessary second authority.
