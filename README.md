# TeleChat — Google-stack feasibility build (v0.1.0)

An original, responsive messaging web app for the TeleChat PRD. **This is Phase 0: a deployable technical feasibility build, not a publicly released product or a completed implementation of every P0 feature.** No fabricated users, messages, delivery acknowledgments or live links. The Google services must be configured and tested by the operator.

## What is in this build

- Original deep-indigo and mint UI: sign-in, onboarding, inbox, exact-username lookup, direct chat, Saved Messages, file attachment/download, profile settings and theme switch.
- Google OAuth authorization-code **pilot** flow with browser-generated randomness, state/nonce checks, server exchange, one-time login completion and hashed 8-hour session tokens. The approved Google identities must be Gmail or Google Workspace accounts. Google tokeninfo is used for the feasibility test, not for production token validation.
- Private owner-controlled Sheets and Drive initialization with separated message spreadsheet, raw cell writes, bounded table caps and universally scoped IDs.
- Member-only direct chats, canonical pair keys, ordered text sends and retry idempotency; only actual server-committed messages are marked Sent. Private attachment access with size/type/signature/hash checks and no direct Drive link exposure.
- Serialized client RPC and foreground polling; no WebSockets, fake online status or instant-delivery guarantee.
- Ten local automated logic tests; they use fakes for Google APIs and are not a substitute for integration testing.

## Directory layout

```
apps-script/
  appsscript.json       V8 manifest, Sheets advanced service and scopes
  Code.gs               HTML Service entry point, RPC dispatcher
  Setup.gs              owner-run data initialization and limited cleanup
  Repository.gs         schema, writes, locks, caps, validation
  Auth.gs               OAuth spike and sessions
  Chat.gs               user discovery, direct/saved conversations, send/history
  Media.gs              restricted transfer
  Index.html            actual app interface
  Styles.html           original responsive design
  Client.html           browser logic and RPC adapter
tests/
  logic.test.cjs        Node test harness
  local-test-results.txt
README.md              this guide
PILOT_CHECKLIST.md     required two/three-account checks and remaining roadmap
```

## Deploy privately on Google (no Node server or third-party backend)

### 1. Prepare a dedicated owner account

Create a dedicated Google account (or authorized Workspace account) for the pilot. Do not use a Google Drive containing unrelated sensitive documents. The app runs with the deploying account's permissions, so use a dedicated test account and keep the Drive tree, spreadsheet files, script project and Cloud project private. Do not give ordinary pilot users editor access.

Go to [Google Apps Script](https://script.google.com/) and choose **New project**. Name it TeleChat Pilot.

### 2. Add the source

From the extracted ZIP, open each file in `apps-script/`.

- For each `.gs` file, create a Script file in the editor with the same basename (e.g. Code, Setup, Repository, Auth, Chat, Media); paste the file content. Replace the default Code.gs.
- For Index.html, Styles.html and Client.html, create HTML files with the corresponding names, then paste their contents.
- Open Project Settings, enable **Show "appsscript.json" manifest file in editor**, then replace the manifest with the provided contents.
- Check Services includes Sheets API (v4, identifier Sheets). If using a standard Google Cloud project, enable Google Sheets API there too.
- Save everything.

### 3. Initialize the data stores

In the Apps Script editor, select and run `setup_` as the operator. Approve the requested Apps Script scopes on the dedicated account. If the editor does not list the underscore-suffixed function, temporarily use a local editor-only function `function manualSetup(){return setup_();}`, run it, then delete that wrapper **before any web deployment**. Do not expose an owner setup method to the web app.

Expected result: a restricted TeleChat_Data folder with Core, Media (Chats, Avatars, Temp), and Backups folders; separate TeleChat Core and TeleChat Messages spreadsheets and their versioned tabs. Script Properties will hold the created resource IDs. The pilot remains disabled by design.

Inspect the owner Drive resources: **General access: Restricted**; no pilot-account collaborators, no public links, and no inherited public/shared-parent permissions. If setup failed partially, inspect Drive and Script Properties before retrying; do not abandon old resources or clear ID properties indiscriminately.

### 4. Create the web app deployment

In Apps Script: Deploy > New deployment > Web app. Set Execute as **Me** (deploying owner) and choose the narrowest Google audience that permits your test users (for general Gmail accounts, the signed-in Google-account audience; do not choose anonymous public access). Copy the actual deployed `https://script.google.com/macros/s/.../exec` URL. Do not use a /dev URL as the OAuth redirect.

### 5. Configure Google OAuth

In [Google Cloud Console](https://console.cloud.google.com/), create/select the dedicated pilot Cloud project. Set up Google Auth Platform branding, audience (external testing or internal as appropriate), and only the necessary OAuth test-user accounts. Enable Google Sheets API in any standard Cloud project associated with the Apps Script project.

Under Clients, create an OAuth client with type **Web application**. Register the exact /exec URL copied above as an authorized redirect URI. The code requests only `openid email profile` from the user; OAuth client credentials belong on the server only.

In Apps Script Project Settings > Script Properties, add:

| Name | Value |
| --- | --- |
| OAUTH_CLIENT_ID | Client ID from your Google Cloud project |
| OAUTH_CLIENT_SECRET | Client secret from Google Cloud (never paste in chat or public source) |
| OAUTH_REDIRECT_URI | The exact /exec deployment URL registered as a redirect |
| PILOT_EMAILS | Comma-separated Gmail/Workspace test accounts; e.g. your test accounts A, B, C |
| PILOT_ENABLED | true only after the settings and access have been reviewed |

Do not change the generated database IDs. Do not include your secret in the HTML, ZIP, public source code, or browser console. Use different credentials/resources for separate environments. If the OAuth redirect or permission flow fails, keep real-user access disabled — do not work around it with browser-provided user IDs or anonymous writes.

### 6. Open and test

Open the deployed /exec URL on a desktop browser. Use the sign-in button, open the Google sign-in in a separate tab, then return to the original tab. The browser completes its bound login attempt via RPC. Profile creation lets you choose a unique username. A second independent browser (not just the same logged-in identity) should choose another approved account and distinct profile.

Run PILOT_CHECKLIST.md from start to finish. To update the script later, edit the existing deployment and select a new version; configure the exact redirect URL if it changes. To stop the pilot, set PILOT_ENABLED=false and remove access/deactivate the deployment if necessary.

## Local tests (optional, Windows-friendly)

On your PC, extract the ZIP, install Node.js (modern LTS, no npm dependencies), open Terminal/PowerShell in the extracted TeleChat folder, then run:

```powershell
node --test tests/logic.test.cjs
```

Tests execute the actual server handler logic with in-memory Sheets/Drive substitutes and a stubbed identity response. They do not authenticate against Google or prove Apps Script deployment compatibility.

## Important known limits / release gate

- **No live Google deployment or browser integration has been performed.** Your Google owner account, Cloud OAuth test credentials, and independent test accounts are needed to finish Phase 0.
- The OAuth tokeninfo endpoint is a debugging/feasibility verifier. Before real-user production release, replace it with a vetted production ID-token verification solution, independently reviewed and approved, and pass real redirect/session tests. Do not release if Google restricts the chosen redirect method.
- Sheets repository uses capped full-table reads for feasibility; it is not a scalable indexed/sharded event store. No full transactional multi-tab protocol or event cursor syncing yet; the immutable message row is the single commit. An upload that succeeds before a lost response can leave an orphan; orphan cleanup is manual and needs an automated retention process in P0. The current message sheet cap is 10,000 rows; this is not a capacity claim.
- Media downloads are file downloads, not a full preview/gallery; signatures are limited checks, not malware scanning. The proposed 5 MiB maximum must be verified with real Apps Script RPC, browsers and owner quotas. Never share the underlying Drive resources publicly.
- Read/delivered receipts, replies, edit/delete, block/report, pin/archive/mute, privacy settings, full search, groups/channels, moderation, event repair/background jobs and backup/restore are **not implemented yet**. They are Phase 1 under the supplied PRD, gated on Phase 0 validation.
- Voice/video calls, phone OTP, native push, secret chats, stories, bots and large-scale channels are later milestones; some require additional infrastructure. No interface buttons imply those features work. Standard pilot messages are server-readable.
- No load test, quota test, mobile browser verification, security review, or restore test has yet been performed on Google.

## Official references

- Apps Script web apps: https://developers.google.com/apps-script/guides/web
- HTML Service async RPC: https://developers.google.com/apps-script/guides/html/communication
- Advanced Google services: https://developers.google.com/apps-script/guides/services/advanced
- RAW cell writes: https://developers.google.com/workspace/sheets/api/reference/rest/v4/ValueInputOption
- OAuth web server flow: https://developers.google.com/identity/protocols/oauth2/web-server
- OIDC and production validation: https://developers.google.com/identity/openid-connect/openid-connect
- Google quotas: https://developers.google.com/apps-script/guides/services/quotas

All UI is original and built with system fonts and CSS; no proprietary messaging platform assets, external images or icon packs used.
