# Local connector prototype

This prototype is **not a live connection in the public Pages site**. Use a private local checkout; never commit OAuth client JSON or exported account metadata. No existing ChatGPT account grants are inherited.

1. In your own Google Cloud project, enable Gmail API and/or Drive API, configure OAuth consent/test users, and create a Desktop application OAuth client. Both metadata scopes are restricted; public distribution may require verification. Use a consenting test account. See https://developers.google.com/identity/protocols/oauth2/native-app and https://developers.google.com/workspace/gmail/api/auth/scopes and https://developers.google.com/workspace/drive/api/guides/api-specific-auth.
2. Save the OAuth client JSON outside the checkout. Install the optional runtime in a virtual environment:

```sh
python3 -m venv ~/.venvs/nexus-connector
~/.venvs/nexus-connector/bin/pip install -r runtime/requirements.txt
~/.venvs/nexus-connector/bin/python runtime/connector.py gmail --client ~/private/google-desktop.json --output ~/private/nexus-gmail.json --limit 10
````

Use drive in place of gmail for Drive metadata. The parent output directory must already exist and should be private. The CLI asks for account confirmation before listing and confirmation before saving. It does not persist access tokens or refresh tokens; Google consent may survive exit and can be revoked in account settings. The saved snapshot is sensitive even without provider IDs. Delete it when finished.

Build Nexus per README, then run `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`. Open http://127.0.0.1:8000/#local and select Import private metadata. A snapshot is an explicit local copy, not a live view; thread membership and folder containment reflect only the bounded returned subset. No bodies, attachments, live file access, private links, write actions, or persistent account nodes. A local host name check is not a comprehensive defense against malicious same-origin software. Only run a trusted checkout on a dedicated local port. Real OAuth is not qualified by CI; the adapters and import contract are fixture-tested. Future live runtime will need per-account authority, revocation, per-operation scopes, isolated transport, secure storage and an audited command boundary.

## Paired live metadata refresh
Build the site and install runtime/requirements.txt in a virtual environment. From the repository root run `python -m runtime.gateway --connector gmail --client ~/private/google-desktop.json --port 8000` (or drive). Confirm the account in the terminal. Copy the generated pairing code into Local files → Live account metadata and explicitly refresh. The grant lasts 15 minutes or five refreshes, whichever comes first for retrieval; disconnect remains available until expiry. The server keeps credentials in process memory, not browser storage. Each refresh uses the existing bounded metadata adapter and replaces the previous local collection after successful validation. Disconnect removes the loaded collection and closes the local session; it does not revoke Google consent. No account writes, bodies, attachments or background synchronization. A trusted local process can still access local services; do not expose the companion to the network. Refresh has fresh session identities rather than stable remote IDs. Real OAuth remains operator-qualified.

Qualification uses synthetic metadata and mocked provider responses only. No account is authorized by CI, and no real OAuth tokens are used. The local companion is not a multi-user authentication service. No write operation is exposed, even with a valid pairing code.
