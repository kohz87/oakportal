# Tests and scripts

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## scripts
scripts/check-codemap.mjs — Checks that docs/CODEMAP.md and docs/codemap/ list every in-scope file once and no missing file
scripts/check-lines.mjs — Fails if a file exceeds 450 lines of code
scripts/check-one-function.mjs — Fails when a source file declares more than one top-level function or component
scripts/check-screens.mjs — Playwright visit of every screen at 1440/768/390

## scripts/lib
scripts/lib/count-code-lines.mjs — Counts lines of code, ignoring blanks and comments

## scripts/lib/screens
scripts/lib/screens/check-width.mjs — Visits one screen at one viewport width, screenshots it and reports problems
scripts/lib/screens/concrete-path.mjs — Replaces dynamic route segments with resolved ids ([rid] and [did] use the form that holds them)
scripts/lib/screens/constants.mjs — Shared settings for the screen check (URLs, widths, timeouts, output folder)
scripts/lib/screens/first-line.mjs — First line of an error message
scripts/lib/screens/inspect-page.mjs — Browser-side layout facts for the current page
scripts/lib/screens/normalize-entry.mjs — Normalizes a screen-paths entry into an object
scripts/lib/screens/problems-for.mjs — Turns page layout facts into a list of problems
scripts/lib/screens/screenshot-file.mjs — Builds the screenshot file path for a width and path
scripts/lib/screens/sign-in.mjs — Signs in through the login form for the screen check
scripts/lib/screens/visit-paths.mjs — Visits every screen path at one width, optionally signed in, and collects failures

## scripts
scripts/one-function-exceptions.json — Files allowed to hold more than one function
scripts/screen-paths.json — Paths visited by check-screens

## tests/integration
tests/integration/advisory-lock.test.ts — Tests for the advisory lock helper
tests/integration/audit.test.ts — Audit writing tests
tests/integration/auth.test.ts — sign-in, sessions, Argon2 sign-in and bcrypt upgrade, change-password
tests/integration/companies-crud.test.ts — Tests for the company services (contacts gate, owner membership, one-transaction update, deleted-company edits, BigInt cap, date round trip)
tests/integration/is-workspace-member.test.ts — Tests for isWorkspaceMember
tests/integration/contacts-crud.test.ts — Tests for the contact services, merge, reveal permission and short ID numbers
tests/integration/list-duplicate-pairs.test.ts — Tests for the duplicate pair list, scope, permission and master order
tests/integration/workspace-members.test.ts — Integration tests for listWorkspaceMembers (workspace scope, inactive users)
tests/integration/batch-a-fixes.test.ts — integration tests for the Batch A fixes
tests/integration/esigning-core.test.ts — covers the email-fix rotation and the refused link copy for read-only and agent callers.
tests/integration/esigning-flow.test.ts — added route-level sign test, decline-before-code, and parallel-guess lockout.
tests/integration/esigning-signer-file.test.ts — integration tests for the signer file access rules.

## tests/integration/helpers
tests/integration/helpers/create-test-workspace.ts — Creates an isolated test workspace
tests/integration/helpers/delete-test-workspace.ts — Deletes a test workspace and its rows
tests/integration/helpers/make-membership.ts — Membership factory
tests/integration/helpers/make-role.ts — Role factory
tests/integration/helpers/make-user.ts — User factory
tests/integration/helpers/make-workspace.ts — Workspace factory
tests/integration/helpers/person-ctx.ts — Person Ctx builder
tests/integration/helpers/test-db.ts — Loads the db client against the test database
tests/integration/helpers/unique-suffix.ts — Unique test suffix

## tests/integration
tests/integration/load-test-env.ts — Points DATABASE_URL at TEST_DATABASE_URL
tests/integration/mail-outbox.test.ts — Outbox and SMTP mail tests
tests/integration/permissions.test.ts — Permission check tests
tests/integration/rate-limit.test.ts — Tests for rate limiting
tests/integration/run-job.test.ts — Job runner tests
tests/integration/scoped-coverage.test.ts — Checks every business model is covered by the scoped client
tests/integration/scoped-db.test.ts — Workspace scoping tests
tests/integration/acra-communication-fixes.test.ts — Tests for ACRA client lookup and communications of deleted companies
tests/integration/shared-crm.test.ts — Tests for ACRA, audit history, communications and relationship services
tests/integration/store-file.test.ts — File storage tests

## tests
tests/setup.ts — Sets TZ to Asia/Singapore

## tests/integration
tests/integration/calendar.test.ts — Tests for business calendars
tests/integration/catalog.test.ts — Tests for service catalog
tests/integration/client-services.test.ts — Tests for client services
tests/integration/deadlines.test.ts — Tests for deadlines
tests/integration/pipelines.test.ts — Tests for pipelines
tests/integration/rules.test.ts — Tests for deadline rules: versions and publishing
tests/integration/tasks.test.ts — Tests for tasks
tests/integration/reconcile-deadlines.test.ts — Reconcile of service deadlines: add, re-date, cancel, idempotence
tests/integration/deadline-proof-route.test.ts — Access rules of the deadline proof download route

## tests/integration/helpers
tests/integration/helpers/make-service-catalog.ts — A family, a variant (annual), a published rule with one required parameter and one FILE milestone, and the link

## tests/seed-work
tests/seed-work/pick-stages-to-complete.test.ts — Tests for pickStagesToComplete

## scripts/lib/screens
scripts/lib/screens/first-record-id.mjs — Opens a list page and returns the id of the first record link
scripts/lib/screens/read-seed-value.mjs — Reads the first capture of a pattern from a seed file
scripts/lib/screens/resolve-ids.mjs — Finds one real id per record kind for the screenshot run
scripts/lib/screens/resolved-ids.mjs — Holds the ids resolved at run time, keyed by record kind

## Phase 3: documents (vault, requests, templates, generation)

tests/integration/generation.test.ts — integration tests: batch, validation, comments, permissions
tests/integration/helpers/make-pdf-bytes.ts — builds a made-up PDF for tests
tests/integration/helpers/make-png-bytes.ts — builds a PNG header for tests
tests/integration/helpers/make-vault-user.ts — workspace, member and company fixture
tests/integration/helpers/make-zip-bytes.ts — builds a zip for DOCX/XLSX test files
tests/integration/requests-flow.test.ts — DB test: create, send, public upload, item received, request resolved, expiry, race
tests/integration/template-data.test.ts — DB test: every catalogue key resolves for a seeded company
tests/integration/templates.test.ts — integration tests for services and PDF render against the test...
tests/integration/vault-client-link.test.ts — client-link uploads: binding, cancelled requests, agents
tests/integration/vault-documents.test.ts — list, detail, update, tags, links, duplicates, bin, file
tests/integration/vault-upload.test.ts — upload rules, types, duplicates, permissions, file bytes

## Forms and intake (added with the forms and intake build)
tests/integration/forms-builder.test.ts — Integration tests for the builder services
tests/integration/forms-public-upload.test.ts — Integration: real multipart upload and submit routes link files to the response
tests/integration/forms-public.test.ts — Integration: save, resume, submit, rate limit, 404, 403"}],"container":null,"stop_reason":"end_turn","stop_sequence":null,"stop_details":null,"usage":{"input_tokens":2,"cache_creation_input_tokens":2909,"cache_read_input_tokens":266124,"output_tokens":6678,"output_tokens_details":{"thinking_tokens":2979},"server_tool_use":{"web_search_requests":0,"web_fetch_requests":0},"service_tier":"standard","cache_creation":{"ephemeral_1h_input_tokens":0,"ephemeral_5m_input_tokens":2909},"inference_geo":"global","iterations":[{"input_tokens":2,"output_tokens":6678,"cache_read_input_tokens":266124,"cache_creation_input_tokens":2909,"cache_creation":{"ephemeral_5m_input_tokens":2909,"ephemeral_1h_input_tokens":0},"type":"message"}],"speed":"standard","fallback_credit":null},"input_transformations":[],"diagnostics":null,"context_management":null},"serverClassifierRequest":"7d3c90d0-a7e5-4785-94f1-c57e979ab093","apiBlockIndex":1,"requestId":"req_011ChS7inGZBny4G5XBszLAa","requestRef":"4778b8c6-b8df-4cf9-955a-71cb20419264","requestedModel":"claude-haiku-5-5","promptCacheRequested":"5m","attributionAgent":"general-purpose","type":"assistant","uuid":"d7bf9ae8-db58-450d-9509-6d5b9aa41c25","timestamp":"2026-11-26T19:47:45.779Z","advisorModel":"claude-fable-5-2","effort":"medium","perTurnEffort":"medium","madeBy":"model","userType":"external","entrypoint":"cli","cwd":"/home/raven/oaktree/oakportal/app","sessionId":"c8a12f32-349e-485e-81f0-2fee725184c5","version":"2.1.332","gitBranch":"HEAD","slug":"glittery-wobbling-wave-of-c8a12f32-349e-485e-81f0-2fee725184c5","dataFlowOn":true}
tests/integration/forms-seed.test.ts — Seed runs twice without duplicates
tests/integration/forms-submit.test.ts — Integration tests for submission, drafts, uploads, links and review
tests/integration/intake-extraction.test.ts — Integration tests, mocked AI provider
tests/integration/agreements-flow.test.ts — Tests for agreements flow (this area).
tests/integration/billing-engine.test.ts — engine integration tests (9)
tests/integration/billing-seed.test.ts — seed integration test
tests/integration/forms-public-fixes.test.ts — Tests for forms public fixes (this area).
tests/integration/intake-fixes.test.ts — integration tests for ID masking, linking before apply, accept-all and decide locking, and the ID number applier.
tests/integration/link-proposal-record.test.ts — integration tests for linking, permissions, status, workspace scope and audit.
tests/integration/money-coa.test.ts — chart of accounts integration tests
tests/integration/money-fx.test.ts — FX integration tests

## scripts/lib/screens (form children)
scripts/lib/screens/resolve-form-children.mjs — Finds a real form response id and draft id (and their form) for the screenshot run
scripts/lib/screens/skip-unresolved-path.mjs — Skips agreement screen paths when no agreement exists to open.
tests/integration/admin-identity.test.ts — last-Admin, self-removal, matrix, invite and reset link, suspension tests
tests/integration/agreements-fixes.test.ts — integration tests for the fixes above.
tests/integration/audit-log.test.ts — audit list, filters, paging, redacted detail and export
tests/integration/billing-fixes.test.ts — integration tests for the blockers and should-fix items above
tests/integration/connectors.test.ts — connector services against the database, host check mocked
tests/integration/home.test.ts — integration tests: ranking, Score flag, permission filtering
tests/integration/mcp-settings.test.ts — MCP and token integration tests
tests/integration/recycle-bin.test.ts — bin list, restore and guarded purge
tests/integration/workspace-backups.test.ts — workspace backups; prune test uses scheduled backups
tests/integration/workspace-settings.test.ts — rename, logo and permissions
tests/integration/review-p56-b.test.ts — review fixes: backups, admin locking, token revocation, invite expiry, Score connect race, Need a fix
tests/role-seeds.test.ts — Seeded role grants: backup and mcp Admin-only, connectors read-only for Manager, Auditor limits
