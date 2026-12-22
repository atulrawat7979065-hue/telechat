# TeleChat — Product Requirements Document (PRD)

**Version:** 1.0 (implementation-ready proposal)  
**Date:** 20 December 2026  
**Product:** Original, mobile-first messaging and community application  
**Backend:** Google Apps Script + Google Sheets + Google Drive  
**Status:** Proposed requirements; scope and performance targets must be validated in a pilot.

## 1. Product vision

Build TeleChat, an independent messaging app inspired by the convenience and feature breadth of modern messaging platforms. People should be able to privately message friends, share files, create groups and broadcast channels, discover communities, and manage their privacy from a fast, accessible interface.

TeleChat must use its own branding, visual identity, icons, layouts, and assets. It is not an official Telegram client, must not use Telegram's logo or proprietary content, and must not imply affiliation or interoperability with Telegram.

The initial release will be a responsive web application accessible on Android, iOS and desktop browsers. A packaged native Android/iOS application is a later milestone, not an assumption that the initial web deployment is a native or installable PWA.

### 1.1 Goals

- Deliver a functional, multi-user messaging application, not just a frontend mockup.
- Use Google Sheets as the source of truth for structured records, Google Drive for private file objects, and Google Apps Script for authorization, validation, APIs and background work.
- Make core messaging, groups, channels and file sharing work end to end for a small, restricted pilot.
- Clearly distinguish features achievable with the requested stack from features needing additional infrastructure or browser support.
- Support future migration without changing public entity IDs or the client API contract.

### 1.2 Target users and roles

- **Regular user:** creates an account, discovers permitted contacts, sends messages, shares files and joins communities.
- **Group owner/admin/moderator:** manages members, invites, posting permissions, topics and moderation.
- **Channel owner/editor/moderator/subscriber:** publishes or receives broadcast posts according to permissions.
- **Platform admin:** reviews reports, manages suspensions and operational settings; cannot silently bypass normal privacy rules through the product UI.
- **Support/operator:** monitors quotas, failures and backups with minimal access to personal message content.

### 1.3 Priority definitions

- **P0 — MVP:** must work before pilot release.
- **P1 — Extended Google-stack:** release after P0, with quotas, privacy and device constraints tested.
- **P2 — Advanced / conditional:** include in roadmap; not promised to run reliably on Sheets, Apps Script and Drive alone. Separate infrastructure, specialist review or native clients may be necessary.

## 2. Feature requirements and roadmap

### 2.1 Account, identity and profile

| Priority | Requirement |
|---|---|
| P0 | Sign in with a verified Google identity; persistent account, sign out and session expiry. |
| P0 | Unique case-insensitive username, display name, avatar, short bio and optional status. |
| P0 | Find users by exact username or consented discovery; start a conversation; block/unblock and report. |
| P0 | Privacy settings for profile visibility, last seen, discoverability, invitations and read receipts where supported. |
| P1 | Contact list, contact requests, favorites, optional contact import with explicit consent, QR profile link. |
| P1 | Multi-device sessions, active session list and remote logout, download account data, account deletion workflow, optional app lock where device security allows. |
| P2 | Phone-number registration and SMS OTP (requires a trusted SMS/identity provider), independent password recovery, passkeys and optional two-step verification. |

### 2.2 Direct and saved messaging

| Priority | Requirement |
|---|---|
| P0 | One-to-one conversations, Saved Messages (private self-chat), text, emoji, image and document messages. |
| P0 | Reply with original message reference; edit own messages; delete for self and, under policy, delete for everyone. |
| P0 | Sent, delivered and read states based on actual server acceptance, recipient sync and explicit read acknowledgment. |
| P0 | Conversation list, last-message preview, unread counts, cursor pagination, basic search, pin chats, archive and mute. |
| P0 | Retry failed sends; deduplicate retries; show pending/failed/offline states without claiming delivery. |
| P1 | Forward messages subject to chat policy; copy, select multiple, quote, mentions, hashtags, reactions, pinned messages, message links and jump to original. |
| P1 | Drafts, chat folders, scheduled messages, silent send, polls/quizzes, spoiler formatting, code formatting, link cards, location pins, message auto-delete, stickers and original GIF-library integration only with licensed assets/provider. |
| P1 | Voice notes and short video notes where verified device permissions and media encoding support them; otherwise attach recorded files. |
| P2 | True live typing/presence, instant multi-device synchronization, large-scale global full-text search, live location and translation/transcription integrations. |

P0 may provide approximate last active/typing through throttled heartbeats; it must label stale presence and never claim instant WebSocket delivery. Basic search is scoped to the caller's chats and bounded windows, with clear paging or limits.

### 2.3 Groups and community discussion

| Priority | Requirement |
|---|---|
| P0 | Create, rename and leave a private group; group image, description, creator, member list, invite link with expiry and revocation. |
| P0 | Owner/admin/member roles; add/remove members, post permissions, promote/demote, ban/unban, report, mute and member-level restrictions. |
| P0 | Group messages, replies, attachments, unread counts, basic pinned announcement, event history for membership changes. |
| P1 | Public group handles, join requests, topics/threaded discussions, slow mode, mention notifications, voting, welcome messages, admin logs, scheduled announcements, hide old history from new users. |
| P2 | Massive supergroups, voice rooms, livestreaming, advanced antispam classification, geographically replicated infrastructure. |

### 2.4 Channels and broadcasts

| Priority | Requirement |
|---|---|
| P0 | Public/private channel, subscribe/unsubscribe, owner/editor/subscriber roles, channel description and avatar. |
| P0 | Authorized publishers create, edit, delete and pin posts with text and supported media; subscribers receive posts in chronological order. |
| P0 | Private invite link, posting permissions, channel search/discovery (public metadata only), mute. |
| P1 | Scheduled/silent posts, reactions, polls, views and unique viewer estimates, subscriber trends, separate linked discussion group, join requests, publisher signature, protected forwarding UI and message links. |
| P2 | Large-scale delivery fan-out, live broadcasts, paid subscriptions, paid posts and creator monetization. |

Copy/forward restrictions affect supported in-app actions only; do not promise prevention of screenshots, screen recording or copying outside the app.

### 2.5 Media, calls and social features

| Priority | Requirement |
|---|---|
| P0 | Upload, preview, download and share supported file types; image thumbnail, filename, type, size, progress, retry and clear errors. |
| P0 | Conversation shared-media browser (photos and files), private Drive access and attachment deletion rules. |
| P1 | Short audio/video playback, media gallery, mixed-media album, captions, voice notes, file filters, expiring stories, story visibility, story archive and reactions/replies. |
| P1 | Basic bot commands and automated replies via allowlisted internal handlers; bot permissions, consent and rate limits. |
| P2 | One-to-one voice/video calls, call history, missed calls, camera/mic control, ringtone, screen sharing; group calls and streams require media infrastructure. |
| P2 | Programmable bots/webhooks, mini-app platform, marketplace, rich third-party integrations, media transcoding/streaming, large/resumable uploads, animated sticker ecosystem, business profiles and automated quick replies. |
| P2 | App-store Android/iOS clients, background push notifications, native contact sync, offline-first encrypted cache and native file integration. |

For calls, a future client uses WebRTC and a dedicated signaling/ICE design; reliable connections require suitable STUN/TURN, and group media generally requires a conferencing server. Sheets may store call metadata, never raw audio/video streams. Do not display fake working call controls. An optional P1 call spike requires supported browser camera/mic permissions and successful test calls on restrictive networks; failed tests keep calls disabled.

### 2.6 Notification and customization

- **P0:** in-app unread badge, new message indicator, configurable mute, accessible toast/error feedback, light/dark theme, responsive interface.
- **P1:** notification preferences by chat and mentions, foreground browser notification where supported and consented, themes, custom chat wallpapers, font-size settings, localization (English/Hindi initially), accessibility controls.
- **P2:** native push/background delivery with a supported push service, service worker or native app; OS-level notifications when closed; richer custom packs and premium personalization, multiple-account switching, device-specific auto-download and storage controls.

### 2.7 Privacy, safety and administration

- **P0:** user blocking, message/user/group/channel report, community membership access controls, private chat authorization, rate limiting, spam controls, role checks, report queue, moderation actions, account suspension, audit logs, quota dashboard.
- **P1:** granular discovery/profile rules, per-conversation retention, export and account deletion status, appeals, configurable abuse thresholds, member/admin reports, consent history and backup/restore tooling.
- **P2:** audited end-to-end encrypted secret chats with device key management, forward secrecy, key verification, secure multi-device synchronization and specialist cryptographic review; advanced automated moderation and fraud prevention.

Standard chats in the Google-stack MVP are server-readable. HTTPS and provider protections do not equate to end-to-end encryption. Never mark standard chats E2EE, private from the service operator or impossible to recover. No custom cryptography or unsupervised payment flow.

## 3. User experience and screens

Use an original brand: deep indigo + mint accents, clean rounded surfaces, readable contrast and original wordmark. Avoid an exact clone of any existing messaging interface. Respect reduced motion, keyboard navigation, focus visibility, readable text, semantic landmarks and screen-reader names.

### 3.1 Screens

| Screen | Information and user actions |
|---|---|
| Sign-in/onboarding | Google sign-in, username setup, privacy choices and error/retry states. |
| Inbox | Search, conversations, tabs or filters for direct/group/channel, unread state, set archive/mute/pin, new chat. |
| Chat | Header with name/avatar and privacy-aware status, paginated messages, composer, attachment picker, reply/edit state, message menu and send state. |
| Discover / contacts | Find permitted users and public communities, join or start chat, empty results and privacy safeguards. |
| Group/channel creation | Choose type/visibility, enter details, invite members, configure permissions and post rules. |
| Conversation details | Shared media, memberships, notification controls, links, roles, leave/report/block. |
| Saved Messages | Private notes and shared files, accessible from inbox. |
| Settings | Profile edit, privacy, appearance, notifications, session and account controls with available features clearly differentiated. |
| Stories (P1) | Story list, create/view, visibility picker, expiration, reporting and replies. |
| Admin console | System health/quotas, report queue, moderation history, users/communities, policy settings, backup status; strict operator access. |

Mobile: single-column navigation and bottom destinations for Inbox, Discover and Settings; chat occupies full screen when opened. Desktop: responsive sidebar with main conversation pane; optional contextual details panel. Keep major actions reachable with touch and do not overload the chat composer.

Every list/form must have loading, empty, offline, permission-denied, save-success and error states. Destructive actions require confirmation where appropriate; never expose feature controls that do nothing.

## 4. Architecture and implementation stack

The central architecture must stay on the requested Google services.

```text
Android / iOS / desktop browser
        |
        | HTTPS; Apps Script HTML Service; authenticated RPC
        v
Google Apps Script (V8 JavaScript)
   |-- Auth, Session, Authorization, Validation, RateLimit
   |-- Chat, Message, Group, Channel, Search, Moderation
   |-- Media, Sync, Notification, Admin, Jobs, Repository
   |
   +-- Google Sheets: records, event log, membership, metadata
   +-- Google Drive: private media and restricted backups
   +-- Script Properties: server-only config and credentials
   +-- CacheService: short-lived hints, never authorization truth
   +-- LockService: short critical sections / concurrency control
   +-- Time-driven triggers: expiry, scheduling, repair, backups
```

### 4.1 Frontend

Host an HTML Service web application using HTML, CSS and modular JavaScript (or a prebuilt React/Vite bundle tested in the Apps Script iframe). Use a lightweight state store and promise wrapper around google.script.run, accessible components and local in-memory state. A client-side build is allowed; the deployed runtime still uses Apps Script. Use original visual assets and appropriately licensed icons; maintain an asset attribution record.

Use a single server RPC dispatcher with an action allowlist and private helper functions, rather than allowing arbitrary client function names. HTML Service's sandbox and asynchronous call behavior must be tested. Do not assume custom CORS headers, same-origin cookies, service worker registration, streaming routes or native device access are available in Apps Script hosting. Native clients later require a proven authenticated HTTP transport or an additional secure gateway.

### 4.2 Backend module layout

- Code.gs / App.gs: doGet shell and narrowly exposed rpc(request); allowlist, request IDs, error envelope.
- Auth.gs / Sessions.gs: verified Google identity mapping, session issuance/validation/revocation and privacy checks.
- Users.gs / Chats.gs / Groups.gs / Channels.gs: profiles, identity, memberships, role actions and invites.
- Messages.gs / Sync.gs / Search.gs: message events, sequence cursor, read receipts, bounded search and history.
- Media.gs: Drive access, owner/membership policy, validation, upload completion and attachment references.
- Moderation.gs / Admin.gs: reports, enforcement, privileged operations and audit.
- Repository.gs / Schema.gs: exact tab mappings, batch I/O, schema version and indexes.
- Jobs.gs / Config.gs / Security.gs: triggers, maintenance, server secrets, limits, sanitization and structured failure logging.
- Index.html / Styles.html / Client.html: UI, RPC adapter, screens, components, localization and state.

No Firebase, MongoDB, Supabase, custom Node server or paid tools are required for the P0 Google-stack pilot. P2 integrations are optional and need approval.

### 4.3 Deployment model

Use a dedicated Google owner/service operator account, not personal spreadsheets with unrelated data. Keep database sheets and the Drive storage tree inaccessible to ordinary app users. Deploy the pilot web application as the deploying identity with restricted pilot audience where the account permits; because the script executes with owner privileges, every RPC MUST independently authenticate and authorize the caller. Never identify the user from a browser-supplied email/user ID or assume Session.getActiveUser() always yields the visitor in this execution mode.

Use verified Google OAuth/OIDC login, initially allowlisted accounts. Run a technical spike for authorization-code flow through the chosen Apps Script redirect deployment: state bound to a one-time browser login attempt, exact registered redirect URI, server-side code exchange, verify identity with a vetted implementation, enforce issuer/audience/expiry/nonce as applicable, require verified account identity, and key accounts by immutable Google subject. No credential secrets or owner OAuth token may be sent to frontend. If a safe identity and session flow cannot be implemented within the selected runtime, pause pilot release and explicitly approve a managed identity/gateway solution; do not fall back to plaintext passwords or public anonymous writes.

Use an authenticated, opaque high-entropy session secret generated with browser cryptographic randomness and bound to the completed one-time login; store only the session-secret digest on the server, enforce TTL, rotation/revocation and user status. Keep credentials out of URL query strings, logs and spreadsheet-visible plaintext. Prefer memory-only session storage for the pilot; use an independently reviewed persistence design if long-lived multi-device access is implemented.

## 5. Google Sheets database specification

Create one private core spreadsheet and one or more private message/event shard spreadsheets. Initialize sheet headers with a versioned setup script. Use stable UUID-style public IDs, unique normalized usernames and UTC ISO timestamps; Sheets row numbers are not identity. Store user-generated cell values as literal text (RAW writes with Advanced Sheets API or equivalent safe escaping); prevent spreadsheet formula injection and never treat client text as formulas.

All records have appropriate created_at/updated_at timestamps where applicable. Keys listed first are primary identifiers; UNIQUE means enforce under server-side lock. Status/deletion fields should preserve auditability until retention rules permit physical purge.

| Tab | Columns (proposed) |
|---|---|
| Users | user_id, google_sub, username_norm UNIQUE, username, display_name, email, avatar_attachment_id, bio, status, created_at, updated_at, last_active_at |
| UserSettings | user_id, discovery_mode, photo_visibility, last_seen_visibility, invite_policy, read_receipts, notification_json, theme, locale, updated_at |
| Sessions | session_id, user_id, token_digest, device_label, created_at, expires_at, last_seen_at, revoked_at |
| LoginAttempts | attempt_id, state_digest, browser_binding_digest, nonce_digest, created_at, expires_at, consumed_at |
| Contacts | user_id, contact_user_id, relation_status, alias, created_at, updated_at; unique pair |
| Blocks | blocker_user_id, blocked_user_id, created_at; unique pair |
| Chats | chat_id, type (direct/group/channel/saved), direct_pair_key, owner_id, title, description, avatar_attachment_id, is_public, handle_norm, posting_policy, settings_json, latest_event_seq, last_message_id, created_at, updated_at, status |
| ChatMembers | chat_id, user_id, role, membership_status, joined_at, allowed_history_from_seq, last_delivered_seq, last_read_seq, mute_until, archived, pinned_rank, updated_at; unique pair |
| Invites | invite_id, chat_id, token_digest, creator_id, expires_at, max_uses, use_count, revoked_at, requires_approval |
| JoinRequests | request_id, chat_id, user_id, status, requested_at, resolved_by, resolved_at |
| Messages (sharded) | message_id, chat_id, create_seq, sender_id, client_message_id, kind, body_text, reply_to_id, forward_ref, topic_id, created_at, edited_at, deleted_at, expire_at, commit_state |
| MessageEvents (sharded) | event_id, chat_id, event_seq, kind, entity_id, actor_id, payload_json, created_at, commit_state; unique chat_id + event_seq |
| MessageHides | user_id, message_id, created_at; unique pair |
| Attachments | attachment_id, owner_id, chat_id, message_id, drive_file_id, display_name, mime_type, bytes, sha256, status, created_at, deleted_at |
| Reactions | message_id, user_id, emoji, created_at; unique permitted reaction key |
| PinnedMessages | chat_id, message_id, pinned_by, pinned_at |
| Topics | topic_id, chat_id, title, created_by, created_at, status |
| Drafts | user_id, chat_id, body_text, reply_to_id, updated_at; unique pair |
| Polls / PollVotes | poll_id, message_id, question, option_json, closes_at, anonymous; vote_id, poll_id, user_id, option_ids_json, voted_at |
| ScheduledMessages | job_id, chat_id, sender_id, payload_json, run_after, state, attempts, last_error, created_at |
| Stories / StoryViews | story_id, user_id, attachment_id, caption, audience_json, expires_at, status; story_id, viewer_id, viewed_at |
| Notifications | notification_id, user_id, chat_id, event_id, kind, read_at, created_at, status |
| Reports | report_id, reporter_id, target_type, target_id, reason_code, note, status, assigned_to, resolution, created_at, resolved_at |
| ModerationActions | action_id, target_type, target_id, action, actor_id, reason, expires_at, created_at |
| AuditLog | audit_id, actor_id, action, target_type, target_id, result, request_id, created_at |
| RateLimits | actor_hash, bucket, window_start, count, expires_at |
| Idempotency | actor_id, action, client_request_id, payload_digest, outcome_id, state, created_at, expires_at |
| ShardIndex | chat_id/bucket, spreadsheet_id, tab_name, seq_min, seq_max, status, updated_at |
| Jobs / SchemaVersion | job_id, job_type, checkpoint, state, attempts, run_after, last_error; version, applied_at, checksum |

P0 needs Users, UserSettings, Sessions, LoginAttempts, Contacts, Blocks, Chats, ChatMembers, Invites, Messages, MessageEvents, MessageHides, Attachments, PinnedMessages, Reports, ModerationActions, AuditLog, RateLimits, Idempotency, ShardIndex, Jobs and SchemaVersion. P1 tables are introduced by explicit schema migrations. Optional fields must be validated; never assume arbitrary JSON supplied by clients is trustworthy.

### 5.1 Storage and concurrency

- Batch read/write ranges; maintain bounded lookup indexes; never scan all message rows for every poll. Keep hot shards small and archive by policy before limits approach. Prevent duplicate direct chats with a canonical sorted user pair key.
- Allocate monotonic per-chat event sequence numbers under a short script lock. Deduplicate message sends by sender_id + client_message_id; do not re-run a completed request if its payload changes.
- Sheets is not a transactional relational DB. Multi-tab writes use durable PENDING/COMMITTED state and a repair job. Only committed records appear to clients; retries should finish or recover partial operations. Release locks in finally blocks; return a retriable busy error if lock acquisition times out. Do not hold a lock during Drive uploads/network calls.
- Edits, deletes, membership changes and reactions produce new event sequence numbers, so a cursor sees updates to older messages. Store authoritative message state and version; repair summary/index inconsistencies after interrupted writes.
- Read receipts use monotonic high-water marks per membership (delivered and read separately); never mark read just because a poll returned metadata. Authorization must use current durable membership/privacy state, not a stale cache.
- Keep backups, sensitive indexes and any temporary exports private. Verify restore procedure and reconcile media references afterwards.

## 6. Google Drive media design

Suggested restricted folder tree:

```text
TeleChat_Data/
  Core/
  Media/
    Avatars/
    Chats/{chat_id}/{year_month}/
    Stories/
    Temp/
  Backups/
  Exports/
```

Drive file IDs stay server-side; Attachment IDs are the public reference. Do not use "anyone with the link" sharing for private uploads. The media endpoint checks authenticated current membership, allowed history, parent-message visibility, block/access policy, attachment state and ownership before returning a preview/download. A former member cannot fetch an attachment by knowing its ID. A user's downloaded copy cannot be remotely recalled.

P0 upload/download uses tested HTML Service binary-form upload or bounded encoded byte transfer with authenticated request metadata; for download, use a membership-checked RPC returning a small encoded payload and client-generated Blob. Set an initial **5 MiB per-file product cap**, adjustable only after testing; large files, media streaming and private direct-download gateways remain conditional. This is a pilot cap, not a Google Drive capacity claim.

Validate file sizes, extensions, signatures where practicable, and a strict MIME allowlist. Treat untrusted files as downloads; disallow executable/HTML/SVG active payloads in MVP previews. Generate safe thumbnail formats, never embed third-party HTML or unsafe data URLs, and escape filenames. Scan/quarantine or decline risky file types; P0 does not claim malware-free files. Network/storage changes during an upload must fail safely. Keep unattached files in Temp and purge after grace period; upload state is INITIATED → STORED → ATTACHED (or FAILED/EXPIRED). Verify file-byte hash and message ownership before finalizing.

## 7. API and real-time behavior

### 7.1 RPC contract

Use one authenticated dispatcher in Apps Script: rpc(request). The application uses google.script.run for calls from HTML Service. Example logical payload:

```json
{
  "version": "1",
  "action": "message.send",
  "requestId": "client-generated-unique-id",
  "sessionToken": "<opaque-session-secret>",
  "data": {
    "chatId": "chat-id",
    "clientMessageId": "client-generated-message-id",
    "type": "TEXT",
    "text": "Hello!"
  }
}
```

Success: {"ok":true,"requestId":"...","data":{...}}. Failure: {"ok":false,"requestId":"...","error":{"code":"FORBIDDEN","message":"Access denied","retryable":false}}.

Resolve user identity exclusively from the validated session. Use standardized application error codes: UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, INVALID_INPUT, CONFLICT, RATE_LIMITED, BUSY, QUOTA_EXCEEDED, PAYLOAD_TOO_LARGE, INTERNAL. Avoid leaking record existence or implementation details. Use cursor pagination, bounded limits, UTC date strings and typed validated payloads. Public HTTP integration, if later needed, must explicitly handle Apps Script redirects, auth and actual status/header limitations; do not assume an Express-style REST server.

### 7.2 Action catalog

| Area | Action names |
|---|---|
| Identity | auth.begin, auth.complete, auth.logout, auth.sessions, auth.revokeSession |
| Profiles | user.me, user.update, user.find, user.block, user.unblock, user.settings |
| Inbox | chat.list, chat.get, chat.createDirect, chat.createSaved, chat.archive, chat.pin, chat.mute |
| Messages | message.send, message.list, message.edit, message.delete, message.hide, message.read, message.delivered, message.search, message.react, message.forward, message.pin |
| Sync | sync.pull (inbox + active chat cursors), presence.update |
| Groups | group.create, group.update, group.members, group.invite, group.join, group.leave, group.setRole, group.remove, group.ban, group.joinRequest |
| Channels | channel.create, channel.update, channel.subscribe, channel.unsubscribe, channel.publish, channel.stats |
| Media | media.uploadInit, media.uploadComplete, media.preview, media.download, media.remove |
| Extended | draft.save, poll.create, poll.vote, schedule.create, schedule.cancel, story.create, story.list, story.view, story.delete, bot.command |
| Moderation | report.create, admin.reports, admin.resolve, admin.suspend, admin.audit, admin.health |
| Account lifecycle | account.export, account.delete, account.deletionStatus |

Action names are contract proposals, not implemented endpoints. Enforce P0/P1/P2 feature flags and per-action authorization. Do not expose admin or future actions until their control paths are implemented and tested.

### 7.3 Message send flow

1. User types a message, optionally replies or selects a completed attachment. UI assigns clientMessageId and shows a local Pending item.
2. Server authenticates the session, checks membership, current block/rate/posting rules, size and data types.
3. Under short lock, deduplicate, reserve event sequence, write the message/event pending state and complete durable commit. Update conversation summary or mark it for repair.
4. Return committed message ID and sequence. Sender shows Sent; the receiver's next successful sync sees the committed event.
5. Receiver acknowledges receipt after successful message sync; mark Delivered. When the recipient actually views the chat, send monotonic read cursor; mark Read according to privacy settings.
6. On timeout, retry with the same clientMessageId. Merge the optimistic local item into the committed record; never create a duplicate.

### 7.4 Sync strategy

Use bounded delta polling instead of pretending Apps Script supplies persistent WebSocket connections. One consolidated request per active client, initially 5–10 seconds in an active chat, 20–60 seconds idle, pause or slow on hidden tabs, wake on focus and after sending. Apply jitter and exponential backoff for busy/error responses. Never poll separately for every chat. Queue client calls, coalesce presence updates and avoid overlapping poll requests.

The response contains allowed chat updates and committed events after each cursor, next cursor, observed server time and hasMore. Limit results (initially 50), page older history by sequence, and provide a snapshot/resync path if cursors are too old or an access change invalidates history. Acknowledge delivered/read separately. Presence is approximate and expires. Do not write heartbeats to Sheets every second.

## 8. Security and privacy acceptance requirements

- **Authentication:** every protected operation requires a verified, nonexpired, unrevoked session and active account. Server-side actor identity cannot be overwritten by the request.
- **Authorization:** deny by default for chat, message, attachment, member role and admin actions; check role and current membership on each operation, not just list screens. Group/channel owners cannot be demoted by unauthorized admins; safe ownership transfer or deletion is required.
- **Privacy:** exact-username discovery by default; do not expose email, phone, private member lists, hidden profiles, private media or last seen against the user's settings. Block rules deny new direct sends, with defined shared-community behavior.
- **Input and output:** escape message text and filenames; sanitize explicitly allowed formatting; prohibit script execution; guard Sheets formula injection; enforce lengths/types and quotas. Validate external URLs, avoid unsafe automatic fetching and avoid storing an entire message body in logs.
- **Sessions and secrets:** keep Google client secret, server config and owner credentials in server-only configuration; restrict editors/admins. Never store passwords, cleartext session tokens or owner access tokens in Sheets. Use separate dev/staging/prod credentials and data.
- **Abuse:** rate limit identity attempts, lookup, messages, invite redemption and uploads per actor; use restricted intake, deny banned users, report throttling, block controls, review queue and auditable admin decisions. Server limits must resist parallel races.
- **Retention:** define active retention period with operator approval, expire scheduled/deleted data by policy, remove orphan files, provide export/deletion workflow and disclose backup retention. An operator may retain limited records required for safety/recovery; explain this to users.
- **Security release tests:** negative tests for forged user IDs, cross-chat file reads, invite expiry/reuse, unauthorized edits/deletes, moderator escalation, replay, blocked sends, session expiry, invalid MIME, formula payloads, malicious HTML and concurrent retries. Obtain independent security review before broad public launch.
- **Truthful claims:** display privacy policy describing server-readable messages, Google processing, moderation and retention. No claims of full anonymity, E2EE, guaranteed deletion of downloaded copies or guaranteed 24/7 uptime.

## 9. Non-functional requirements and capacity

The design is for a small beta, not Telegram-scale infrastructure. Google states Apps Script has a six-minute execution limit, 30 simultaneous executions per user and 1,000 per script; quotas depend on account/service and can change. Use publishing-account load testing, because owner-executed requests may contend for a single identity's quotas. HTML Service client calls are asynchronous and concurrency-limited. Google Sheets has a finite cell/resource ceiling; do not use maximum capacity as a latency target.

| Metric | Proposed pilot target (not a guarantee) |
|---|---|
| Pilot population | Up to 100 registered users, 10 concurrently active; validate before expanding. |
| Group/channel cap | Initial 50 members per group or channel; increase only after fan-out/sync tests. |
| Message body and files | 4,000 Unicode characters; 5 MiB per attachment initially; configurable. |
| Send latency | Aim for p95 ≤ 3 seconds on representative pilot connection, excluding upload. |
| Sync latency | Aim for p95 ≤ 12 seconds for foreground active chats; no instant/closed-app guarantee. |
| Pagination | 50 messages/events per page by default; fixed maxima and bounded server scans. |
| Initial throughput test | 10 clients, 1 message/user/minute over 30 minutes, polling enabled; zero unauthorized disclosures or duplicate committed messages. |
| Data integrity | Every acknowledged send eventually has one committed durable message; detect and repair partial writes. |
| Backups | Daily restricted snapshot, 7-day provisional rolling retention; target RPO 24 h and RTO 4 h only after restore drill verifies. |
| Accessibility | Keyboard operable, visible focus, good contrast, accessible labels and readable mobile layout. |

Monitor execution latency, sync/poll rates, quota exceptions, active clients, lock waits, pending transactions, shard growth, Drive utilization, failed jobs and report queue age. Set thresholds before release. On quota pressure, slow polling, temporarily reject nonessential requests with retry hints, stop new registrations if necessary and keep data consistent. Sheets, Apps Script and Drive have account-level storage/usage costs and limits; do not advertise unlimited/free operation.

## 10. Delivery plan and definition of done

### Phase 0 — Technical feasibility

- Create a test owner account, private DB spreadsheet, Drive folders and restricted web app; verify OAuth redirect and session validation, HTML Service access, mobile layout, private 5 MiB transfer, quota/latency, and reliable batch writes with contention.
- Proceed only when identity, private data transport and multi-user isolation are demonstrated. If secure login/media cannot work as designed, document the blocker and choose a safe alternative before coding around it.

### Phase 1 — MVP foundation

- Versioned setup/migration script, design system, onboarding/profile, auth/session checks, chat list, discovery, direct chat + saved messages, text send/delta sync, read/delivered states, edit/delete/reply, pin/archive/mute.
- Private Drive attachments, direct/group/channel permissions, invites, core groups/channels, basic search, report/block, admin moderation, quota/error handling and basic backup/restore.

### Phase 2 — Extended features

- Advanced message tools, chat folders, reactions, pings/mentions, scheduled/expiring messages, topics, polls, join requests, channel comments, advanced community controls, contacts, drafts, stories, limited voice/video notes, media gallery and internal bots.
- Add multi-device/security controls, account export/deletion, richer moderation and localization; verify every addition against capacity and privacy tests.

### Phase 3 — Conditional advanced features

- Investigate native/PWA deployment, push service, phone OTP, WebRTC with TURN/signaling and possible conferencing server, robust encrypted secret chat architecture, rich bot/mini-app platform, payment provider, large uploads, public search and scalable data migration.
- Keep Sheets/Apps Script/Drive for pilot/core operations only until performance or security requirements force a change; do not market missing features as shipped.

### 10.1 Release acceptance tests (P0)

1. A permitted user signs in and creates a unique username; duplicate usernames and invalid sessions are rejected.
2. Two separate browsers can discover allowed profiles and create exactly one direct chat; both see text messages within the tested sync target.
3. A network failure after server acceptance, followed by retry, creates one durable message and one displayed message; ordering corrects after reconnect.
4. Delivered/read statuses change only after recipient acknowledgment and according to applicable privacy policy.
5. Sender can edit/delete own messages; authorized recipients see updates via delta sync. Unrelated or unauthorized users cannot edit, delete, search or list them.
6. A user can upload a supported image/document and a permitted recipient can preview/download it. An unrelated user and revoked member cannot access it even with its attachment ID.
7. Group owner can invite a member; roles and posting restrictions work; expired/revoked invites fail; removed members lose access as specified.
8. Channel editor can publish; ordinary subscriber cannot publish. Private channel data is hidden from nonmembers; leaving stops access to restricted posts.
9. Blocking prevents new direct sends. Reports can be submitted; only platform admin can review/resolve/suspend, with an audit event.
10. Search, archive, mute, pin and saved messages persist across reloads. Unread state is correct after multi-page history and reconnect.
11. Forced partial write is recoverable without exposing uncommitted data; cleanup removes orphan media; restore drill recovers expected records and file references.
12. Mobile and desktop layouts, keyboard, empty/loading/error/offline states, auth expiry, rate limits, quota errors and privacy negative tests pass; no dead buttons or fake feature states.

### 10.2 Developer handoff

Delivery must contain complete Apps Script source modules, HTML/CSS/JS client, original licensed assets, appsscript.json manifest with minimum necessary scopes, setup/migration script with exact sheet headers and Drive folders, server-only configuration checklist, seed data for development only, deployment guide, sample request/response documentation, automated logic and integration test cases, pilot load test results, security checklist and known limitations. Never embed live spreadsheet IDs, client secrets or privileged tokens into committed client code.

## 11. Decisions to confirm before production scope

These are provisional assumptions, not user-approved commitments:

- Name and visual identity: TeleChat (rename as desired), original interface.
- First target: mobile-friendly web beta rather than a native app-store release.
- Identity: verified Google account for P0; phone login is a later integration.
- Capacity, retention and budget: small restricted pilot; caps/retention are product choices to validate. No unlimited users, storage or Telegram-size communities promised.
- Roles, moderation staffing and privacy policy: owner/operator approval required before real user onboarding.
- Additional P2 services: approval required before adopting extra infrastructure, call relays, push providers, SMS, payments or encryption architecture.

## 12. Source notes and implementation references

Official Google and platform documentation used to verify constraints (accessed 20 December 2026); recheck before deployment.

- Google Apps Script quotas: https://developers.google.com/apps-script/guides/services/quotas
- Google Apps Script web app deployment/execution identity: https://developers.google.com/apps-script/guides/web
- HTML Service RPC and async behavior: https://developers.google.com/apps-script/guides/html/communication
- HTML Service iframe restrictions: https://developers.google.com/apps-script/guides/html/restrictions
- Apps Script lock service: https://developers.google.com/apps-script/reference/lock
- Apps Script best practices: https://developers.google.com/apps-script/guides/support/best-practices
- HTTP response restrictions/redirects: https://developers.google.com/apps-script/reference/content/text-output
- Google Sheets and Drive file sizes: https://support.google.com/drive/answer/37603
- Google Drive sharing and permissions: https://developers.google.com/workspace/drive/api/guides/manage-sharing
- Google OAuth web server authorization flow: https://developers.google.com/identity/protocols/oauth2/web-server
- WebRTC signaling and peer connections: https://webrtc.org/getting-started/peer-connections
- Browser Push API and service workers: https://developer.mozilla.org/en-US/docs/Web/API/Push_API

## 13. Copy-paste instruction for the implementing AI/developer

Implement this PRD in phases, beginning with the Phase 0 feasibility spike and P0 only. Build an original TeleChat interface and a genuinely functioning multi-user Google Apps Script backend, Google Sheets structured database and private Google Drive file store. Deliver a versioned setup script that creates tabs, exact headers, indexes, folders and configuration. Use verified server-side identity, per-action authorization, privacy-safe media access, short critical sections, durable idempotency and cursor-based synchronization. Implement every P0 acceptance test; report failures and blocked requirements honestly. Do not substitute mock data, public file links, hardcoded authentication, unverified actor IDs, dummy controls, simulated delivery or an unrelated backend. Keep P1/P2 controls feature-gated until their dependencies and tests are complete. Final output must include all source files, manifest, configuration instructions and an end-to-end test/deployment guide.
