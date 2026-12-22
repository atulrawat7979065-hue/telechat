# TeleChat Phase 0 — live integration checklist

Release status: **BLOCKED / NOT YET VERIFIED ON GOOGLE**. All live checks below must pass in a restricted test deployment before proceeding to the PRD's Phase 1. Do not put real private messages in this build.

| Test | Steps / expected result | Live status |
|---|---|---|
| Setup | Dedicated owner runs setup twice. First creates private stores; second recognizes configured stores. Verify correct tabs and version. | Pending |
| Access | Open /exec while signed out and with non-approved Google account. No data or write access; login denied. | Pending |
| OAuth | Approve account A. Return to original tab. Verified immutable Google identity, correct issuer/audience/expiry/nonce; browser binding checked; replay denied. | Pending |
| Login cancellation | Reject Google consent or close the new tab. No session. Start over works. | Pending |
| Browser isolation | Attempt to complete A’s state using other browser binding. Denied. Check no raw token in Sheets or URLs. | Pending |
| Profiles | A registers unique username; B registers another; duplicate case-insensitive username fails. Lookup only exact approved usernames. | Pending |
| Direct chats | A finds B; B finds A; both create direct chat concurrently. Same stable ID; one chat row. | Pending |
| Send | A sends and B polls; B sends and A polls. Both show correct sequence. Only accepted server writes say “Sent”; no read/delivered claims. | Pending |
| Retry | Cause connection interruption after send; retry same ID; one committed row. Attempt changed contents with same ID; denied. | Pending |
| Isolation | Approved third account C tries A/B chat ID; direct RPC message list/write fails; C cannot see chat in inbox. | Pending |
| Files | Send small supported PNG/JPG/PDF/TXT and then exactly 5 MiB. Verify recipient can download bytes; compare hash using local tool. Unsupported or oversize file fails. | Pending |
| Private access | Confirm recipient can't access uncommitted file ID; C can't fetch attached file ID; file and folder are Restricted. No Drive file ID returned to client. | Pending |
| Data safety | Send literal =1+1 and HTML script-looking text; Sheets stores text (not formula) and browser displays literal content. | Pending |
| Logout and expiry | Sign out, attempt RPC with revoked token; reject. Reopen page; require login. Force test session expiry in private sheet; reject. | Pending |
| UI | Desktop and phone browsers: keyboard navigation, focus, narrow widths, search, composer, file download, dialog, failed send/discard, dark mode and sync failure. | Pending |
| Contention/quotas | Record latency when two (then up to ten approved) clients send/poll with test traffic. No duplicate messages or authorization failures. Measure upload/download duration and Google quotas. | Pending |
| Operator disable | Set PILOT_ENABLED=false; all protected actions fail. Remove deployment access after completing test. | Pending |

## Phase 1 work after all feasibility gates pass

The original PRD's P0 acceptance requirements remain the source of truth. Build the exact schema/migration with normalized memberships, message event shards and indexes; durable pending/committed repair; cursor-based sync; monotonic explicit delivery/read ACKs; profile privacy and blocking; replies, edits, deletes, hidden messages; pin/archive/mute/search; media previews and orphan lifecycle; group and channel roles, invites, membership revocation and public discovery; admin reports, suspensions and audit; quota health; backup and restore drill; independent security review.

Do not use the spike's simple schema as an already-approved production schema. Stable public IDs are UUID-style. Preserve IDs when migrating test data, if any, after operator and privacy review.

## Implementation proof

See tests/local-test-results.txt for local test execution. The local test suite deliberately stubs Google APIs; a green test result cannot establish an OAuth callback, file transfer, real Sheets consistency, Google quota/latency, or multi-user isolation on Google itself. Record live test timestamps and results in a separate operator-controlled log. Do not log tokens, content, credentials or raw identity data.
