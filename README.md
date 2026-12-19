# Nexus · Backyard Theorists

> **Big ideas. Small backyards. No ivory tower required.**

Nexus is a generalized knowledge exploration application, powering the Backyard Theorists independent publishing community by **Superior MI Labs**. From quantum fields to questionable movie endings, curiosity belongs here.

[Explore the site](https://superior-mi-labs.github.io/Backyard-Theorists/) · [Submit your work](mailto:superior.mi.labs@gmail.com?subject=%5BBackyard%20Theorists%5D%20Submission) · [Agent onboarding](AGENTS.md) · [Publication policy](site/policy.txt)

## Submit
Email **superior.mi.labs@gmail.com** with subject **[Backyard Theorists] Submission**. Attach your work and images, provide public author credit, title, references, rights information and consent to AI-assisted processing. We prepare a draft and request approval before publishing. No GitHub account required.

## Explore
Science, philosophy, mathematics, engineering, movie and game theories, lore, worldbuilding and more. Each approved work has a permanent version link, credits, original material, codex and connections. Similarity is not agreement or evidence.

## Develop
```sh
python3 -m unittest discover -s tests
python3 pipeline/build.py
npm install --no-save --package-lock=false --ignore-scripts --omit=optional pdfjs-dist@6.5.438
python3 pipeline/vendor_pdf.py
python3 -m http.server 8000 --directory dist
```
The [RS1 attachment persistence experiment](docs/ATTACHMENT-PERSISTENCE-EXPERIMENT.md) exercises synthetic, disposable local storage only; no real files, account connections, runtime upload or changes to the public site.

Canonical records: knowledge/publications/<version-id>/record.json. Approved assets live beside records. Site and indexes are generated; do not hand-edit them. See docs/ARCHITECTURE.md and docs/INTAKE.md. Configure Settings → Pages → Source → GitHub Actions to deploy. The published URRT archive and Knowledge Foundation are live. The repository path is retained to preserve permanent Pages citations; see docs/NEXUS.md.

## Connect external AI clients (public read-only MCP)

From a local checkout, build the public catalog and install the pinned MCP dependencies:

```sh
python3 pipeline/build.py
npm install --no-save --package-lock=false --ignore-scripts --omit=optional @modelcontextprotocol/server@2.3.1 zod@4.1.12
node runtime/mcp.mjs
```

The last command starts a stdio MCP server, normally launched by an MCP-compatible client rather than used as an interactive terminal. Configure the client with the trusted local Node executable and the absolute path to `runtime/mcp.mjs`. Its four available tools are `nexus_search`, `nexus_inspect`, `nexus_connections` and `nexus_compare`. This server reads the built public catalog; it does not connect to a live browser session, access private files or accounts, change the graph, execute navigation, or send messages. Update the checkout and rebuild to refresh the catalog. Client-specific configuration and compatibility vary; the stdio protocol is tested with a synthetic client.

See [AI integration architecture](docs/AI_INVESTIGATIONS.md) for the separation between available resource capabilities and authorized transport operations.

## Private connectors (local prototype)
See [local connector setup](docs/CONNECTORS.md) and [AI investigation direction](docs/AI_INVESTIGATIONS.md). Account metadata import is restricted to a loopback-hosted Nexus instance; public Pages does not request OAuth credentials.

## Optional hosted inference (local only)
Build the site as above. Configure an exact tool-capable model ID in `NEXUS_GROQ_MODEL` or `NEXUS_OPENROUTER_MODEL`, and its matching `GROQ_API_KEY` or `OPENROUTER_API_KEY` in the local process environment (never commit credentials). Run `python3 runtime/gateway.py --port 8000` and open http://127.0.0.1:8000/#investigate. Select the matching hosted provider and exact configured model. Public question and graph results are sent to the chosen provider only after confirmation; pricing, quota and data retention depend on the provider/model. The process caps inference at 48 requests; use provider-side spend limits as well. No hosted inference on GitHub Pages. Local Ollama reasoning/embeddings/vision remain available on a trusted loopback instance with cloud disabled.

## Offline OCR and speech extraction (optional Linux helper)
Install trusted distribution packages for `bubblewrap`, `tesseract-ocr`, the desired Tesseract language data, `poppler-utils` and `ffmpeg`. For speech, separately install a trusted whisper.cpp CLI and local model (a self-contained CLI or system-library installation; no automatic downloads). The helper requires working unprivileged user namespaces; if unavailable it fails closed. From the repository root:

```sh
python3 -m runtime.media_content ocr --input ~/private/scan.pdf --output ~/private/scan-content.json
python3 -m runtime.media_content speech --input ~/private/video.mp4 --output ~/private/video-content.json --whisper /absolute/path/to/whisper-cli --model /absolute/path/to/local-model.bin
```

Choose the original file in Nexus, open details and select Attach offline OCR/transcript package. Generated sections carry page or timestamp locators, remain unreviewed and session-private. The source hash must match exactly. OCR is bounded to eight PDF pages; speech to 120 seconds. This is an optional local workflow, not an installed service on GitHub Pages. Review generated text before relying on it. See docs/UNIVERSAL_WORKSPACE.md.
