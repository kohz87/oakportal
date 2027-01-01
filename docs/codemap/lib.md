# Libraries and entry files (src/lib, src root)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## src
src/instrumentation.ts — Next.js startup hook: validates the environment once per server start
src/instrumentation-client.ts — Next.js browser startup: hears the browser's Back before the app does, and numbers the history where the browser does not

## src/lib/ai
src/lib/agreements/only-letter.ts — Which document goes for signing as an agreement's letter without a question, or null when the person has to say
src/lib/ai/ai-connector-config-schema.ts — Zod schema for decrypted AI connector config
src/lib/ai/complete-request-schema.ts — Zod schema for complete() options
src/lib/ai/complete.ts — Runs one AI completion for a workspace, counts usage
src/lib/ai/get-ai-provider.ts — Builds provider from the AI connector in use (the default, else the only enabled one)
src/lib/ai/is-ai-not-set-up.ts — whether an AI error means no connector can be used yet (none set up, or a default is needed)
src/lib/ai/is-ai-not-set-up.test.ts — Tests that check
src/lib/ai/is-ai-needs-default.ts — whether an AI error means several connectors are on and none is the default
src/lib/ai/is-ai-needs-default.test.ts — Tests that check
src/lib/ai/ai-needs-default-text.ts — the one sentence and hint every screen uses when a default AI connector must be chosen
src/lib/ai/openrouter-provider.test.ts — Tests for OpenRouter provider
src/lib/ai/openrouter-provider.ts — OpenRouter chat completion provider
src/lib/ai/openrouter-request.ts — Builds OpenRouter request body
src/lib/ai/openrouter-response-schema.ts — Zod schema for OpenRouter response
src/lib/ai/types.ts — AI request, result and provider types
src/lib/ai/record-ai-usage.ts — Writes one ConnectorUsageLog row per AI call: purpose, model, tokens, outcome; never the prompt
src/lib/ai/resolve-purpose-model.test.ts — resolver tests
src/lib/ai/resolve-purpose-model.ts — model for a purpose, else the default

## src/lib/async
src/lib/async/map-with-limit.test.ts — Property test: results in order, never more at once than allowed, and nothing started after an error
src/lib/async/map-with-limit.ts — Does work for each item, a limited number at once

## src/lib/audit
src/lib/audit/audit-actor-type.ts — Ctx actor to audit actor type
src/lib/audit/audit-channel.ts — Ctx channel to audit channel
src/lib/audit/audit-client.ts — Minimal client type writeAudit needs
src/lib/audit/write-audit.ts — Writes an audit entry inside the caller transaction; tags the summary when an agent acted directly
src/lib/audit/scope-changed.ts — The audit action of a service that took the current scope of work
src/lib/audit/scope-returned.ts — The audit action of a service that went back to its agreed scope of work

## src/lib/auth
src/lib/auth/clear-session-cookie.ts — Deletes session cookie
src/lib/auth/cookie-constants.ts — Session cookie names (secure and plain)
src/lib/auth/cookie-secure.test.ts — Tests for the secure-cookie helpers
src/lib/auth/cookie-secure.ts — Barrel re-exporting the cookie name and Secure flag helpers
src/lib/auth/create-session.ts — Inserts Session row, returns signed token
src/lib/auth/ctx-for-membership.ts — Builds Ctx for a user in an ACTIVE workspace
src/lib/auth/hash-password.test.ts — Pins the bcrypt cost: 4 under Vitest, 12 without Vitest or with OAKPORTAL_FULL_PASSWORD_COST=1
src/lib/auth/hash-password.ts — bcrypt hash
src/lib/auth/hash-reset-token.ts — SHA-256 of reset token
src/lib/auth/is-cookie-secure.ts — Whether the session cookie should use the Secure flag
src/lib/auth/is-plausible-email.test.ts — Tests for the email spelling check
src/lib/auth/is-plausible-email.ts — Spelling check for an email address (name@firm.com), used by Forgot password
src/lib/auth/load-session-by-token.ts — Validates token, row, expiry, active user; a Microsoft session (the token's via claim, reported as viaMicrosoft) is also refused once its workspace has sign-in off or the person's Microsoft account is unlinked

## src/lib/auth/rate-limit
src/lib/auth/rate-limit/account-digest.ts — Hashes an email so attempt rows never hold plain addresses
src/lib/auth/rate-limit/check-rate-limit.ts — Read-only check of rate-limit keys, returns retry time when blocked
src/lib/auth/rate-limit/count-recent-attempts.ts — Counts attempts under a key inside a time window
src/lib/auth/rate-limit/limits.ts — Rate-limit rules for sign-in and password reset
src/lib/auth/rate-limit/record-attempt.ts — Records one attempt under a key
src/lib/auth/rate-limit/reset-key.ts — Rate-limit key for password-reset requests per account
src/lib/auth/rate-limit/microsoft-sign-in-key.ts — microsoftSignInKey(): per-account key of Microsoft sign-in, apart from the password key
src/lib/auth/rate-limit/sign-in-key.ts — Rate-limit key for sign-in attempts per account

## src/lib/auth
src/lib/auth/read-session.ts — Reads session from request cookie
src/lib/auth/require-ctx.ts — request ctx from the session, wrapped in React cache()
src/lib/auth/revoke-session.ts — Revokes one session
src/lib/auth/revoke-user-sessions.ts — Revokes all sessions of a user
src/lib/auth/session-client.ts — Client type usable for session writes
src/lib/auth/session-cookie-name.ts — Picks the session cookie name for the current environment
src/lib/auth/session-cookie.ts — Cookie name and options (op_session)
src/lib/auth/session-secret.ts — Reads SESSION_SECRET as key bytes
src/lib/auth/session-token.test.ts — Tests for session tokens
src/lib/auth/session-ttl-for.ts — sessionTtlFor(): how long a new session lasts (12 hours, or 14 days with Keep me signed in)
src/lib/auth/session-ttl-for.test.ts — Test: the two session lifetimes
src/lib/auth/seen-cookie-name.ts — Name of the "was signed in" marker cookie (outlives a remembered session, so the sign-in page can say the session ended)
src/lib/auth/no-access-message.ts — The error text for a membership or workspace that is gone, shared by requireCtx and the staff layout
src/lib/auth/session-token.ts — Signs and verifies session JWT (HS256)
src/lib/auth/session-ttl.ts — Session lifetimes: 12 hours, 14 days with Keep me signed in, and 30 days for the "was signed in" marker
src/lib/auth/set-session-cookie.ts — Sets the session cookie (on the cookie jar given, e.g. a redirect response, else the request's); the remember flag decides between a persistent and a session cookie
src/lib/auth/sign-session-token.ts — Signs a session JWT carrying the session row id, and via: "microsoft" for a session opened with Microsoft
src/lib/auth/verify-password.ts — re-export of the password/verify-password function
src/lib/auth/password/is-argon2-hash.ts — detects $argon2id$ and $argon2i$ password hashes
src/lib/auth/password/is-bcrypt-hash.ts — detects $2a$, $2b$ and $2y$ password hashes
src/lib/auth/password/verify-password.ts — verifies a password against a bcrypt or Argon2 hash; false for an unknown or damaged hash
src/lib/auth/verify-session-token.ts — Verifies a session JWT and returns the session id or null
src/lib/auth/verify-session-claims.ts — verifySessionClaims(): the session id and whether the session was opened with Microsoft (the via claim), or null

## src/lib/companies
src/lib/companies/calculate-fye-from-accounts-due.ts — Financial year end worked back from an ACRA accounts due date
src/lib/companies/calculate-fye-from-accounts-due.test.ts — Tests for calculateFyeFromAccountsDue
src/lib/companies/first-fye-day.test.ts — Tests for the first year end rule
src/lib/companies/first-fye-day.ts — The first financial year end day: the earliest stored period starting on the incorporation date, else the year end rule (shared by the overview and the edit page)
src/lib/companies/is-in-office.test.ts — Tests isInOffice by example and over any dates
src/lib/companies/is-in-office.ts — Whether an officer is in office on a day, from the appointment and cessation dates: the one rule every reader uses
src/lib/companies/unknown-former-name-day.ts — The day that stands for "date not recorded" on a former-name row kept without a date
src/lib/companies/map-acra-entity-type.test.ts — Tests for map-acra-entity-type
src/lib/companies/map-acra-entity-type.ts — Maps ACRA entity type and company type description text to a company entity type (shared by the ACRA page and the new-company proposal)
src/lib/companies/officer-term-text.test.ts — Tests for officerTermText
src/lib/companies/officer-term-text.ts — The dates of an appointment in words: "Starts 28 Feb 2027", "5 Jan 2020 · Leaves 31 Mar 2027"
src/lib/companies/percent-to-hundredths.ts — A percentage as whole hundredths, so shareholding totals add up exactly
src/lib/companies/shareholding-total-message.test.ts — Test for the shareholding total message and the hundredths helper
src/lib/companies/shareholding-total-message.ts — The message for a holding that would take a company past 100 % shareholding
src/lib/companies/uen-key.test.ts — Test that a UEN reads the same whatever its capitals and spaces
src/lib/companies/uen-key.ts — The form of a UEN two records are compared by: no spaces, capitals
src/lib/companies/ssic-or-null.ts — Keeps an SSIC code only when it is exactly five digits, else null
src/lib/companies/ssic-or-null.test.ts — Test for the five-digit SSIC rule

## src/lib/contacts
src/lib/contacts/company-suffix-words.ts — The company-ending words ignored when two names are compared
src/lib/contacts/compare-officer-role.test.ts — Tests the officer role order
src/lib/contacts/compare-officer-role.ts — compareOfficerRole(): orders officer roles by the schema's declaration order
src/lib/contacts/contact-detail-for-company.test.ts — Tests which email or phone is used at a company
src/lib/contacts/contact-detail-for-company.ts — the email or phone to use at a company: its own, else Main, else general, else another company's
src/lib/contacts/is-company-officer.test.ts — Tests which officer records count as companies
src/lib/contacts/is-company-officer.ts — Whether an officer record is a company, not a person
src/lib/contacts/is-often-firm-role.ts — Whether an office is one a firm often holds
src/lib/contacts/main-contact-detail.test.ts — Tests picking the Main email or phone
src/lib/contacts/main-contact-detail.ts — a contact's Main email or phone, never one tied to a company, and the where-clause for that rule
src/lib/contacts/name-match-key.test.ts — Test for the forgiving contact-name key
src/lib/contacts/name-match-key.ts — A forgiving key for comparing contact names: ignores case, spaces, punctuation, brackets and company endings
src/lib/contacts/contact-role-options.ts — the roles offered in the Role drop-down
src/lib/contacts/countries.ts — the countries offered for nationality and country of incorporation
src/lib/contacts/country-aliases.ts — nationality words and short forms that stand for a country, for the cleanup
src/lib/contacts/format-phone.test.ts — Tests for format-phone
src/lib/contacts/format-phone.ts — shows a phone number in one format (+65 8849 5113)
src/lib/contacts/group-same-person.test.ts — Tests and a property test: one person only by contact, or by ID number and name
src/lib/contacts/group-same-person.ts — groupSamePerson(): THE rule of who is one person, for lists, print, e-mail and signers: the same contact, or the same ID number under the same name
src/lib/contacts/name-keys.ts — What a name is compared by: letters run together, and its words in order of the alphabet
src/lib/contacts/is-same-name.ts — isSameName(): whether two names are one, case, spaces, order of words and punctuation aside
src/lib/contacts/is-same-name.test.ts — Tests for isSameName
src/lib/contacts/are-two-people.ts — Whether two groups of records are known to be two people: other contacts, or other ID numbers
src/lib/contacts/are-two-people.test.ts — Tests for areTwoPeople
src/lib/contacts/have-other-numbers.ts — Whether the ID numbers recorded of two people are known to differ
src/lib/contacts/same-person/person-entry.ts — A post or holding of a company as the question "Same person?" reads it
src/lib/contacts/same-person/why-not-one-person.ts — Why nobody can say of two people that they are one: another name, number, nationality or kind, or two contacts
src/lib/contacts/same-person/same-person-questions.ts — What a company's page asks about its people: each pair of one name that nothing decides
src/lib/contacts/same-person/same-person-questions.test.ts — Tests and a property test of the questions: a yes to each comes to an end
src/lib/contacts/map-nationality-to-country.test.ts — Tests for map-nationality-to-country
src/lib/contacts/map-nationality-to-country.ts — the country a free-text nationality stands for, or null
src/lib/contacts/order-for-company.test.ts — Tests that order
src/lib/contacts/order-for-company.ts — the order a contact's details are used at a company: its own, then general, then another company's
src/lib/contacts/tel-href.test.ts — Tests for tel-href
src/lib/contacts/tel-href.ts — the tel: link for a phone number

## src/lib/crypto
src/lib/crypto/cipher-format.ts — Cipher constants (v1, aes-256-gcm)
src/lib/crypto/crypto.test.ts — Tests for encrypt/decrypt
src/lib/crypto/decrypt-text.ts — AES-256-GCM decrypt
src/lib/crypto/encrypt-text.ts — AES-256-GCM encrypt
src/lib/crypto/encryption-key.ts — Reads ENCRYPTION_KEY

## src/lib/crypto/id-number
src/lib/crypto/id-number/decrypt-id-number.ts — Decrypts a stored ID number (only revealIdNumber may expose it)
src/lib/crypto/id-number/encrypt-id-number.test.ts — Tests for ID number encryption round trip
src/lib/crypto/id-number/encrypt-id-number.ts — Encrypts a normalized ID number with AES-256-GCM
src/lib/crypto/id-number/hash-id-number.test.ts — Tests for the keyed ID number hash
src/lib/crypto/id-number/hash-id-number.ts — Keyed HMAC hash of an ID number for duplicate lookup
src/lib/crypto/id-number/id-number-last4.test.ts — Tests for the last-four helper, including the 8-character rule
src/lib/crypto/id-number/id-number-last4.ts — Last four characters of a normalized ID number of 9 or more characters; null for shorter
src/lib/crypto/id-number/id-number-prefix.ts — First character of a long ID number, kept for masks
src/lib/crypto/id-number/mask-id-number.test.ts — Tests for ID number masks
src/lib/crypto/id-number/mask-id-number.ts — Builds a display mask such as S••••421D; bare •••• for a recorded short number, null when no ID is recorded
src/lib/crypto/id-number/mask-id-text.test.ts — Tests: maskIdText
src/lib/crypto/id-number/normalize-id-number.test.ts — Tests for ID number normalizing
src/lib/crypto/id-number/normalize-id-number.ts — Upper-cases and strips spaces and dashes from an ID number

## src/lib/ctx
src/lib/csv/parse-csv-text.test.ts — Tests for parse-csv-text
src/lib/csv/parse-csv-text.ts — Reads CSV text into rows of cells (quotes, doubled quotes, CRLF, BOM)
src/lib/ctx/client-link-ctx.ts — Builds the Ctx for a public client link page
src/lib/ctx/system-ctx.ts — Builds the Ctx for background jobs
src/lib/ctx/types.ts — Ctx type (workspace, actor, role, channel)
src/lib/ctx/system-grants-of.ts — The "resource:action" grants a system ctx was created with; empty for any other ctx
src/lib/ctx/system-grants-of.test.ts — Tests for systemGrantsOf
src/lib/ctx/system-grant-store.ts — Module-private store of the permission grants of each system ctx (set and read accessors)

## src/lib/db
src/lib/db/allowed-ports.ts — Database ports allowed by OAKPORTAL_DB_PORTS
src/lib/db/assert-no-nested-writes.test.ts — Tests for the nested-write guard
src/lib/db/assert-no-nested-writes.ts — Rejects nested relation writes in create or update data
src/lib/db/assert-oakportal-db.test.ts — Tests for the Oakcloud database guard
src/lib/db/assert-no-pg-env.ts — Refuses a run with PGHOST, PGPORT, PGDATABASE or similar set in the environment
src/lib/db/assert-oakportal-db.ts — Refuses connection strings that could reach Oakcloud's database and returns the checked values for pg
src/lib/db/assert-safe-query-args.test.ts — Tests for the include/select guard
src/lib/db/assert-safe-query-args.ts — Rejects include or select of relations that are not allowed
src/lib/db/business-models.ts — Models scoped by workspace (CRM, work, documents, e-signing, forms, money and setup and Score models)
src/lib/db/check-nested.ts — Applies the nested-write guard with the known Json fields
src/lib/db/check-write-data.ts — Blocks moving rows to another workspace
src/lib/db/check-query-params.ts — The only query parameters a database URL may carry (schema, sslmode, application_name)
src/lib/db/checked-pg-config.ts — The explicit host, port, database and user a checked connection string becomes
src/lib/db/client.ts — Raw Prisma client (pg adapter), connecting with the checked values
src/lib/db/db-port-constants.ts — Port constants (Oakcloud, default Postgres, allowed default)
src/lib/db/has-nested-write-key.ts — Detects Prisma nested write operators in a value
src/lib/db/is-business-model.ts — Type guard for business models
src/lib/db/is-record.ts — Plain-object type guard
src/lib/db/decode-url-part.ts — Percent-decodes one part of a connection string
src/lib/db/parse-checked-pg-url.ts — Parses a connection string into explicit checked values (no query or PG* bypass)
src/lib/db/nested-write-keys.ts — List of Prisma nested write operator names
src/lib/db/reject-relation.ts — Throws a validation error for a disallowed relation
src/lib/db/scope-create-data.ts — Adds workspaceId to create data
src/lib/db/scope-operation-constants.ts — Prisma operation name lists used by the scoped client
src/lib/db/scope-operation.ts — Per-operation scoping, default deny
src/lib/db/scope-where.ts — Adds workspaceId to where
src/lib/db/scoped-types.ts — Input type helpers that omit the workspace id
src/lib/db/scoped.ts — getScopedDb(ctx): workspace-scoped client extension
src/lib/db/check-query-params.test.ts — Tests for checkQueryParams sslmode

## src/lib/env
src/lib/env/oakcloud-import-enabled.ts — OAKCLOUD_IMPORT_ENABLED read (import is on unless exactly "false")
src/lib/env/oakcloud-import-max-bytes.ts — OAKCLOUD_IMPORT_MAX_BYTES read, default 50 GB
src/lib/env/validate-env.test.ts — Tests for environment validation
src/lib/env/validate-env.ts — Validates required and optional environment variables (including the Oakcloud import settings) with zod at startup
src/lib/env/port-number.ts — Zod schema for a port number environment value
src/lib/env/validate-env-flags.test.ts — Tests for the TRUST_PROXY, MCP_ALLOW_LAN, port and log-level checks

## src/lib
src/lib/errors.test.ts — Tests for error classes
src/lib/errors.ts — AppError and its four typed errors (not found, permission, validation, conflict), each with a code and HTTP status
src/lib/esigning-fields/fit-text-box.ts — Pure layout of text in a field box: wrap, shrink to a minimum, or say it does not fit.
src/lib/esigning-fields/fit-text-box.test.ts — Tests the text box layout.
src/lib/esigning-fields/sort-signer-fields.ts — The order a signer reads fields in: page, top to bottom, left to right.
src/lib/esigning/documents-changed-message.ts — What a page is told that shows an envelope's documents as they were before
src/lib/http-status-of.test.ts — Tests for httpStatusOf
src/lib/http-status-of.ts — HTTP status for any thrown value: the AppError status, else 500

## src/lib/http
src/lib/http/client-ip.ts — client address from the socket header, or the rightmost forwarded entry when `TRUST_PROXY=true`; `undefined` otherwise.
src/lib/http/fetch-pdf.ts — Asks the server for a PDF: its address in this window, or why there is none, in words
src/lib/http/read-capped-form.ts — capped multipart reader

## src/lib/ids
src/lib/ids/chunk-ids.test.ts — Tests for chunkIds
src/lib/ids/chunk-ids.ts — Cuts a list of ids into groups of at most 10,000 for database "in" lists
src/lib/ids/new-id.ts — cuid-style id generator
src/lib/ids/time-of-id.test.ts — Tests (property): timeOfId
src/lib/ids/time-of-id.ts — timeOfId: when an id was made, or null; a hint only, because an id from a browser can be made up

## src/lib/jobs
src/lib/jobs/child-logger.ts — Logger for a job run that adds the run's base fields
src/lib/jobs/advisory-lock-key.ts — The 32-bit Postgres advisory lock key for a lock name
src/lib/jobs/advisory-lock-key.test.ts — Property test that the lock key is a stable 32-bit integer
src/lib/jobs/get-job.ts — Looks up a registered job by name
src/lib/jobs/get-registered-jobs.ts — Lists all registered jobs
src/lib/jobs/is-advisory-lock-held.ts — True when a session holds the advisory lock of a name (reads pg_locks); the sweep uses it to tell a live run
src/lib/jobs/job-store.ts — In-memory job registry map

## src/lib/jobs/jobs
src/lib/jobs/jobs/acra-sync.ts — Daily job: re-imports the ACRA mirror of every active workspace that has synced before, under a system ctx with the ACRA grants; one failing workspace does not stop the rest; fails when all that were tried failed
src/lib/jobs/jobs/acra-sync.test.ts — Tests that the ACRA job syncs each workspace as the system, leaves a never-synced one to Sync now, carries on past a failing one, and fails when all fail
src/lib/jobs/jobs/cleanup-auth.ts — Job: deletes expired sessions, reset tokens, old attempt rows and job history older than 30 days
src/lib/jobs/jobs/deadlines-reconcile.ts — Daily job that reconciles deadlines of every active service in every active workspace
src/lib/jobs/jobs/esigning-expiry.ts — expires envelopes and clears their saved progress, retries PENDING and stale PROCESSING completions, sweeps orphan draft files.
src/lib/jobs/jobs/esigning-reminders.ts — daily job: sends the signing reminders due and counts the mails that failed
src/lib/jobs/jobs/mailbox-sync.ts — job mailbox-sync (every 15 minutes): reads each workspace's shared mailbox into Communication

## src/lib/jobs
src/lib/jobs/register-core-jobs.ts — Registers the built-in jobs (safe to call twice), including sharepoint-filing every 2 minutes
src/lib/jobs/register-core-jobs.test.ts — Tests that acra-sync is registered daily at 04:40 and has a label
src/lib/jobs/register-job.ts — Adds a job to the registry after validating its cron expression (a different cron replaces the job with a warning)
src/lib/jobs/registry.ts — Registers jobs with validated cron
src/lib/jobs/run-job.ts — Runs a job once, records JobRun
src/lib/jobs/skipped.ts — Builds a "skipped" job outcome
src/lib/jobs/start-scheduler.ts — node-cron scheduler (SCHEDULER_ENABLED)
src/lib/jobs/sweep-stale-runs.ts — Marks old RUNNING job rows as FAILED after a restart, except jobs whose advisory lock is still held
src/lib/jobs/sweep-stale-runs.test.ts — Tests that the sweep leaves a run alone while its job lock is held
src/lib/jobs/types.ts — Job handler and definition types
src/lib/jobs/with-advisory-lock.ts — Runs a function under a Postgres session advisory lock

## src/lib/log
src/lib/log/configured-log-level.ts — Log level from LOG_LEVEL, defaulting to info
src/lib/log/error-message.ts — Text for any thrown value
src/lib/log/is-sensitive-key.ts — Whether a key name must be redacted in logs
src/lib/log/level-constants.ts — Log level names and ranks
src/lib/log/levels.ts — Log levels and LOG_LEVEL parsing
src/lib/log/logger.ts — JSON-line logger with redaction
src/lib/log/redact-constants.ts — The redaction marker text
src/lib/log/redact-value.ts — Copies a value for logging with sensitive keys replaced
src/lib/log/redact.test.ts — Tests for redaction
src/lib/log/redact.ts — Redacts sensitive keys in log data
src/lib/log/should-log.ts — Whether a message at a level should be written
src/lib/log/error-code-of.ts — Short string code of a thrown value, if any
src/lib/log/first-line.ts — First non-empty line of a text, shortened, for safe logging
src/lib/log/log-unexpected-error.ts — Logs an unexpected error once through the redacting logger and returns an 8-character error id

## src/lib/markdown
src/lib/markdown/markdown-types.ts — The Markdown tree types (blocks and inline nodes) Score answers are parsed into
src/lib/markdown/parse-markdown.ts — parseMarkdown(): answer text to blocks (headings, paragraphs, fences, lists, quotes, rules, GFM tables), linear and depth-capped
src/lib/markdown/parse-markdown-inline.ts — parseMarkdownInline(): bold, italic, code, links and line breaks; HTML stays text
src/lib/markdown/parse-markdown-list.ts — parseMarkdownList(): bullet and numbered lists, nested by indent up to three levels
src/lib/markdown/parse-markdown-table.ts — parseMarkdownTable(): a GFM pipe table (header, separator with alignment, padded rows) or null
src/lib/markdown/split-markdown-table-row.ts — splitMarkdownTableRow(): the cells of one table row, with \| kept as a pipe
src/lib/markdown/match-markdown-heading.ts — matchMarkdownHeading(): a # to ###### heading line and its level
src/lib/markdown/match-markdown-list-item.ts — matchMarkdownListItem(): a list line with its indent, kind, number and text
src/lib/markdown/match-markdown-link.ts — matchMarkdownLink(): reads [label](url "title") with bounded scans
src/lib/markdown/is-markdown-rule.ts — isMarkdownRule(): a --- or *** or ___ thematic break line
src/lib/markdown/starts-markdown-block.ts — startsMarkdownBlock(): whether a line opens its own block and so ends a paragraph
src/lib/markdown/find-markdown-emphasis-end.ts — findMarkdownEmphasisEnd(): the closing * or _ of an emphasis run, remembering misses
src/lib/markdown/find-markdown-code-end.ts — findMarkdownCodeEnd(): the closing backtick run of a code span, remembering misses
src/lib/markdown/neutralise-markdown.ts — neutraliseMarkdown(): Markdown made safe to write into a downloaded .md file (fences kept, open fence closed, other lines through the line and inline steps)
src/lib/markdown/neutralise-markdown-line.ts — neutraliseMarkdownLine(): one non-fenced line; keeps quote markers, drops a link reference definition with a refused address
src/lib/markdown/neutralise-markdown-inline.ts — neutraliseMarkdownInline(): code spans kept, images become alt text, links keep only http/https/mailto addresses, < and > become entities
src/lib/markdown/neutralise-markdown.test.ts — Test: raw HTML, code kept, scripted links, remote images, reference definitions, open fences
src/lib/markdown/safe-markdown-url.ts — safeMarkdownUrl(): the parsed address if it is http(s):// or mailto:, else null (slashless "https:x", relative and control-character forms refused)
src/lib/markdown/is-numeric-markdown-cell.ts — isNumericMarkdownCell(): whether a table cell is one short number or amount (16 characters or fewer), so it stays on one line
src/lib/markdown/markdown-table-fits.ts — markdownTableFits(): whether a table can sit side by side in the answer window (five columns or fewer, or up to ten when the caller passes a budget above the normal 240px for the maximised window, and the longest words, capitals counted wider, fit the budget); wider ones become stacked rows
src/lib/markdown/parse-markdown.test.ts — Test: tables, lists, code fences, quotes, headings, HTML kept as text, 4000-character pathological inputs well under 250 ms
src/lib/markdown/parse-markdown-inline.test.ts — Test: inline formatting, links (http ok, javascript: data: vbscript: refused), raw HTML as text
src/lib/markdown/safe-markdown-url.test.ts — Test: the link scheme allow-list and its refusals (slashless https:, whitespace and control-character tricks)
src/lib/markdown/parse-markdown-limits.test.ts — Test: every safety limit fails a test when removed (quote and inline depth, 20 columns, 200 rows, link label and address length, code and emphasis memos, linear growth from 1000 to 4000 characters)
src/lib/markdown/is-numeric-markdown-cell.test.ts — Test: which table cells count as short numbers
src/lib/markdown/markdown-table-fits.test.ts — Test: which tables stay side by side and which become stacked rows
src/lib/markdown/markdown-to-plain-text.test.ts — Tests for markdownToPlainText
src/lib/markdown/markdown-to-plain-text.ts — Score's Markdown answer as plain text for a spreadsheet cell

## src/lib/mail
src/lib/mail/build-graph-message.ts — the JSON body of Graph sendMail: subject, text or html body, To, Cc, files as fileAttachment, the X-Oakportal-Outbox-Id header, saved to Sent Items, no From
src/lib/mail/choose-mail-transport.ts — the one rule: MAIL_MODE=outbox wins, else Microsoft 365 with Send email on gives Graph, else SMTP or the outbox as before
src/lib/mail/choose-mail-transport.test.ts — transport choice for every combination of MAIL_MODE and the Microsoft 365 setup
src/lib/mail/deliver-mail.ts — reads a mail's files and hands it to the chosen transport (file, SMTP or Graph)
src/lib/mail/graph-mail-failure-text.ts — plain note stored on a failed Graph send (status only, never Microsoft's error code); says "may have been sent" after a timeout, a drop or a 5xx other than 503
src/lib/mail/load-graph-mail-setup.ts — the default (else the only) enabled Microsoft 365 connector as a mail setup, or null unless Send email is on and a mailbox is set
src/lib/mail/graph-mail-maybe-sent.ts — true when a failed Graph send leaves it unknown whether Microsoft took the mail (timeout, dropped connection, 5xx other than 503)
src/lib/mail/is-mail-maybe-sent.ts — the MAIL_GRAPH_MAYBE_SENT code and the check callers use to treat such a send as delivered
src/lib/mail/read-sign-in-mail-on.ts — whether the sign-in pages may say email is on: one answer per install (MAIL_MODE, else only when every active workspace has Graph sending, kept 60 s)
src/lib/mail/sign-in-mail-cache.ts — the process's remembered sign-in mail answer
src/lib/mail/clear-sign-in-mail-cache.ts — forgets that answer (connector saved, enabled or made default)
src/lib/mail/cause-code-of.ts — the code on an error's cause, as Node's fetch reports a network failure
src/lib/mail/is-mail-off.ts — whether email is not set up, so that mail goes to the local outbox only
src/lib/mail/resolve-mail-transport.ts — the transport for the next mail of a workspace (used by sendMail and sendQueuedMail)
src/lib/mail/send-via-graph.ts — one POST of a mail from the shared mailbox (JSON when it has files); never sent twice; failures become an AppError safe to store
src/lib/mail/build-graph-mime.ts — Composes a mail with HTML as base64 MIME for Graph, so its plain text goes with it
src/lib/mail/send-via-graph.test.ts — Graph send against the fake Graph: body, MIME for html, JSON with files, header, 202, 400, 403, 429 then 202, 504, timeout, dropped connection, failed sign-in
src/lib/mail/transport-types.ts — MailTransport and GraphMailSetup types
src/lib/mail/build-eml.ts — Builds .eml text for outbox, multipart/mixed when there are files
src/lib/mail/load-smtp-settings.ts — Loads and decrypts SMTP connector
src/lib/mail/mail-schema.ts — Zod schema for a mail message and its attachment references
src/lib/mail/mail-attachments-fit.ts — Whether one mail's files fit the transport: the Graph request limit, or 20 MB in total
src/lib/mail/mail-attachments-fit.test.ts — Tests the attachment size limits
src/lib/mail/load-mail-attachments.ts — Reads a mail's stored files at send time and refuses ones too large for the transport
src/lib/mail/load-mail-attachments.test.ts — Tests loading mail attachments
src/lib/mail/build-eml.test.ts — Tests the outbox text file, with and without files
src/lib/mail/record-outbox.ts — Inserts OutboxEmail row (attachments as name, file id and size, never bytes); the transport column says how the mail was or will be sent (outbox, smtp or graph)
src/lib/mail/send-mail-smtp.ts — SMTP path: send then record outcome
src/lib/mail/send-mail.ts — Single entry point for sending email: outbox, SMTP or Microsoft Graph (the transport comes from resolveMailTransport)
src/lib/mail/send-via-smtp.ts — Sends through nodemailer, with any attachments
src/lib/mail/smtp-config-schema.ts — Zod schema for SMTP connector config
src/lib/mail/types.ts — MailMessage type, with an optional list of stored files to attach, and the loaded attachment type
src/lib/mail/write-outbox.ts — Outbox path: row plus storage/outbox file

## src/lib/links
src/lib/links/deep-links.test.ts — Test: the exact-item links (deadline, overdue filter, batch, letter, envelope)
src/lib/links/envelope-href.ts — envelopeHref(): the page of one e-signing envelope
src/lib/links/generated-batch-href.ts — generatedBatchHref(): the generated list showing one batch only
src/lib/links/generated-document-href.ts — generatedDocumentHref(): the page of one generated document
src/lib/links/open-deadline-href.ts — openDeadlineHref(): the Deadlines page with one deadline's panel open
src/lib/links/overdue-deadline-href.ts — overdueDeadlineHref(): the overdue list with one deadline's panel open
src/lib/links/overdue-deadlines-href.ts — overdueDeadlinesHref(): the Deadlines page filtered to overdue
src/lib/links/draft-workflow-href.ts — The address of the last step of Generate documents for a made draft

## src/lib/nav
src/lib/nav/match-score.ts — Scores how well a route pattern matches a path
src/lib/nav/normalize-path.ts — Strips query, hash, trailing slash
src/lib/nav/page-for-path.ts — Finds page by path (most literal match)
src/lib/nav/pages-in-section.ts — Pages of a section, hidden optional
src/lib/nav/pages.ts — clientlink page now in the Clients section
src/lib/nav/routes.test.ts — `/preview` now maps to the clients section
src/lib/nav/routes.ts — Barrel for nav modules
src/lib/nav/section-of-path.ts — Section for a path
src/lib/nav/sections.ts — SECTIONS list
src/lib/nav/segments.ts — Splits a path into segments
src/lib/nav/setup-groups.ts — Setup groups with their pages
src/lib/nav/types.ts — NavSection, NavPage, group types (section ids include profile)

## src/lib/permissions
src/lib/permissions/has-permission.ts — Boolean permission check
src/lib/permissions/load-role-permissions.ts — Loads role grants once per ctx
src/lib/permissions/permission-key.ts — "resource:ACTION" key
src/lib/permissions/require-permission.ts — Throws PermissionError when not allowed
src/lib/permissions/resources.ts — Permission resource list
src/lib/permissions/role-description.test.ts — Tests for roleDescription and that no seeded role speaks of assigned companies
src/lib/permissions/role-description.ts — What a role says about itself; the first, untrue text of Manager and Staff is shown corrected
src/lib/permissions/to-permission-action.ts — Normalises action names

## src/lib/seal
src/lib/seal/document-seal.ts — What stands for a document, or for a company's signers, when it is told whether two are the same: a mark for each part that leaves the house
src/lib/seal/document-seal-schema.ts — A seal as a page hands it back
src/lib/seal/seal-differences.ts — The one comparison of what somebody saw with what is there now: the labels of the parts that are different
src/lib/seal/print-marks.ts — What a stored PDF was printed with that its document does not hold: marks of the letterhead and of each full ID number

## src/lib/screening
src/lib/screening/sentroweb-error-codes.ts — Every reason a Sentroweb check can have no result
src/lib/screening/sentroweb-error-text.ts — The sentence a person reads for such a reason
src/lib/screening/sentroweb-error-text.test.ts — Tests that each code has a sentence
src/lib/screening/sentroweb-match.ts — The type of one hit that is kept
src/lib/screening/countries/sentroweb-countries.ts — The 250 options of Sentroweb's country list
src/lib/screening/countries/country-aliases.ts — Nationalities and other names for those options
src/lib/screening/countries/country-codes.ts — Country codes of three letters for those options
src/lib/screening/countries/plain-country-text.ts — A country's name in plain form, to compare
src/lib/screening/countries/to-sentroweb-country.ts — The option for a typed nationality, or null; never a guess
src/lib/screening/countries/to-sentroweb-country.test.ts — Tests for it

## src/lib/sharepoint
src/lib/sharepoint/search-drive-items.ts — Graph search by name in a folder and below it, with a page limit

## src/lib/storage
src/lib/ssic/read-ssic-csv.test.ts — Tests for read-ssic-csv
src/lib/ssic/read-ssic-csv.ts — Reads an SSIC CSV (code, description) into valid rows and counts what was skipped
src/lib/ssic/ssic-option-label.test.ts — Tests for ssic-option-label
src/lib/ssic/ssic-option-label.ts — Shows an SSIC code with its description ("62011 · Software development")
src/lib/storage/assert-safe-key.ts — Rejects path-escaping keys
src/lib/storage/build-storage-key.ts — Builds workspace/yyyy/mm/id-name key
src/lib/storage/get-storage-provider.ts — Picks provider (local disk only)
src/lib/storage/is-missing-file-error.test.ts — Tests the missing-file check
src/lib/storage/is-missing-file-error.ts — True when a stored file is not on disk
src/lib/storage/local-disk-provider.test.ts — Tests for local disk provider
src/lib/storage/local-disk-provider.ts — Stores files under STORAGE_PATH
src/lib/storage/read-file.ts — Reads stored file with checksum check
src/lib/storage/none-if-missing.ts — Null for a stored file that is really gone or damaged; any other read error becomes "Try again in a moment"
src/lib/storage/hash-chunks.ts — SHA-256 and size of a stream
src/lib/storage/open-checked-file.ts — Opens a stored file and checks its checksum without holding it in memory
src/lib/storage/part-key.ts — Key of the unfinished file beside its final key
src/lib/storage/read-handle.ts — Reads an open file in chunks
src/lib/storage/stored-file-damaged-error.ts — The error for bytes that do not match their checksum
src/lib/storage/sanitize-file-name.ts — Safe file names
src/lib/storage/store-file-schema.ts — Zod schema, 50 MB limit
src/lib/storage/store-file.ts — Stores bytes and StoredFile row
src/lib/storage/types.ts — StorageProvider interface

## src/lib/graph

src/lib/graph/assert-graph-url.ts — refuses any address that is not https://graph.microsoft.com/v1.0/ after normalising it (the only place a token may go)
src/lib/graph/cache-key-of.ts — cache key from tenant, client and secret fingerprint
src/lib/graph/clear-token-cache.ts — clears every cached token (tests); the app drops one token on a Graph 401 (forgetGraphToken) and the connection test replaces it (freshGraphToken)
src/lib/graph/default-sleep.ts — the real wait between retries
src/lib/graph/fetch-graph-token.test.ts — secret goes to the login host only; a 3xx is an error after one request
src/lib/graph/fetch-graph-token.ts — client-credentials token request (follows no redirect: the body holds the secret)
src/lib/graph/fetch-with-retry.ts — runs a fetch up to 3 times on 429/503 (and 504 for GET, PUT, DELETE) after Retry-After; a Retry-After over 30 s returns the answer at once
src/lib/graph/forget-graph-token.ts — drops the cached token entries that hold a token Graph answered 401 to
src/lib/graph/fresh-graph-token.ts — a new token always asked of Microsoft, then stored in the cache in place of the old one (the connection test uses it)
src/lib/graph/get-graph-token.ts — cached token while fresh, else a new one (freshGraphToken) that is cached
src/lib/graph/graph-collect.test.ts — paging, delta link, off-Graph links refused, page limit
src/lib/graph/graph-collect.ts — reads every page into one list (small lists only) and returns the items and the @odata.deltaLink
src/lib/graph/graph-constants.ts — Graph URLs, retry limits, page limit and its error code, upload limits, default clients folder name
src/lib/graph/graph-credentials.ts — tenant, client and secret the Graph client signs in with
src/lib/graph/graph-error-code-of.ts — Graph's short error code from an error answer, or null
src/lib/graph/graph-error.ts — Graph error with status, Graph's error code and a fixed message (never a token or body)
src/lib/graph/graph-json.ts — a Graph call with JSON in and out (undefined for 202 and 204)
src/lib/graph/graph-pages.test.ts — pages, lazy reads, restart from a saved nextLink, off-Graph links refused
src/lib/graph/graph-pages.ts — reads a collection page by page (async iterator) and hands out each nextLink so a caller can save its place; stops with a 502 GraphError carrying the PageLimit code after 500 pages
src/lib/graph/graph-request.test.ts — bearer header, address guard, retries by method, Retry-After, timeout, error contents
src/lib/graph/graph-request.ts — one authorised Graph call: guard, timeout, retries, no redirects, GraphError on failure; a 401 drops the cached token
src/lib/graph/graph-timing.ts — injectable sleep, clock and request timeout
src/lib/graph/graph-url-of.ts — a path or Graph address checked and ready to call
src/lib/graph/delete-upload-session.ts — deleteUploadSession(): cancels an abandoned upload session without a token, never throws
src/lib/graph/get-upload-status.ts — getUploadStatus(): the next byte an upload session expects (resume), null when the session is gone
src/lib/graph/parse-upload-url.ts — parseUploadUrl(): an upload address only when it is https, a name, with no credentials
src/lib/graph/put-upload-fragment.test.ts — upload fragment: no Authorization, Content-Range, address refusals, retry
src/lib/graph/put-upload-fragment.ts — PUT of one upload-session fragment to its (non-Graph) address, without Authorization; the per-fragment time limit is the caller's
src/lib/graph/read-cached-token.ts — cached token or null
src/lib/graph/retry-statuses-of.ts — statuses retried by method (504 only for GET, PUT, DELETE)
src/lib/graph/retry-wait-of.test.ts — Retry-After, junk values, cap and backoff wait
src/lib/graph/retry-wait-of.ts — wait before a retry: Retry-After seconds or HTTP date, else doubling; null when over the cap
src/lib/graph/token-cache.test.ts — cache and token request tests; a Graph 401 drops the cached token, other errors keep it
src/lib/graph/token-store.ts — in-memory token map
src/lib/graph/write-cached-token.ts — caches a token before its expiry margin

## src/lib/surface
src/lib/surface/assert-staff-surface.test.ts — Tests for the staff-surface guard
src/lib/surface/assert-staff-surface.ts — Throws when staff-only code runs in the public process
src/lib/surface/current-surface.test.ts — Tests for the surface reader
src/lib/surface/current-surface.ts — Reads APP_SURFACE: staff or public
src/lib/surface/is-auth-path.ts — Whether a path is a sign-in, forgot-password or reset-password page, or one of the two Microsoft sign-in routes
src/lib/surface/is-public-path.ts — Whether the public process serves a path
src/lib/surface/is-server-action-request.test.ts — Tests for server-action request detection
src/lib/surface/is-server-action-request.ts — Detects Next.js server action or RSC requests from headers
src/lib/surface/path-constants.ts — Public path prefixes and auth paths
src/lib/surface/path-rules.ts — Pure public/auth path rules for middleware
src/lib/surface/safe-next-path.ts — Accepts only same-site relative paths for the post-sign-in redirect
src/lib/surface/safe-back-href.ts — Accepts only an in-portal path as a Back link (previews and the client page)
src/lib/surface/safe-back-href.test.ts — Tests that a Back link stays inside the portal
src/lib/surface/without-trailing-slash.ts — Removes a trailing slash from a path
src/lib/surface/safe-next-path.test.ts — Tests moved here, plus a backslash case
src/lib/surface/back-trail/arrive.test.ts — Tests arriving at a page: the trail and the scroll to restore
src/lib/surface/back-trail/arrive.ts — updates the trail on arrival and gives the scroll to restore after Back
src/lib/surface/back-trail/back-trail-storage.test.ts — Tests reading and writing the trail in tab storage
src/lib/surface/back-trail/came-by-back.ts — says whether Back led to the page a list is on
src/lib/surface/back-trail/choose-back-href.test.ts — Tests where Back leads, with a property test that it stays in the portal
src/lib/surface/back-trail/choose-back-href.ts — chooses `?back=`, the trail or the parent page; a `?back=` that is only the parent page keeps the parent's own address
src/lib/surface/back-trail/clear-trails.test.ts — Tests that sign-out forgets every trail, Back mark and arrival, and nothing else
src/lib/surface/back-trail/clear-trails.ts — forgets every Back trail in this browser tab (sign-out)
src/lib/surface/back-trail/every-hidden-page-has-back.test.ts — static test that every hidden page has Back, and no second one
src/lib/surface/back-trail/forget-visit.ts — removes a merged or deleted record's address from the trail
src/lib/surface/back-trail/forget-while-deleting.test.ts — Tests forgetting a page around a delete
src/lib/surface/back-trail/forget-while-deleting.ts — Runs a delete with the record's page out of the Back trail, putting it back if refused
src/lib/surface/back-trail/is-form-page.test.ts — Tests which addresses are form pages
src/lib/surface/back-trail/is-form-page.ts — says whether an address is a new, edit, upload, import or builder page
src/lib/surface/back-trail/previous-href.test.ts — Tests the previous address, with a property test
src/lib/surface/back-trail/previous-href.ts — the previous address, skipping form pages, previews of this page and outside addresses
src/lib/surface/back-trail/read-trail.ts — reads the trail from session storage, dropping damaged entries
src/lib/surface/back-trail/record-visit.test.ts — Tests adding to the trail, with a property test
src/lib/surface/back-trail/record-visit.ts — adds an address to the trail, drops a form page left on top, cuts back on a repeat
src/lib/surface/back-trail/take-back-marker.ts — reads that note once and removes it
src/lib/surface/back-trail/types.ts — trail entry and Back marker types, 20-address limit
src/lib/surface/back-trail/write-back-arrival.ts — notes the page a Back button led to
src/lib/surface/back-trail/write-back-marker.ts — notes a Back click for the next page
src/lib/surface/back-trail/write-trail.ts — writes the trail, ignoring blocked storage

## src/lib/time
src/lib/time/days-between.ts — Whole Singapore calendar days between two dates
src/lib/time/format-clock-sgt.test.ts — Tests the Singapore clock time, midnight included
src/lib/time/format-clock-sgt.ts — The 24-hour Singapore clock time of a moment, "14:05"
src/lib/time/format-constants.ts — Time zone, month names and shared date formatter
src/lib/time/format-date-time.ts — Formats a date and time like "25 Nov 2026, 11:24"
src/lib/time/format-date-time-sgt.ts — A date and time in Singapore time with the zone named: "15 Dec 2026, 14:00 SGT"
src/lib/time/format-date.ts — Formats a date like "25 Nov 2026"
src/lib/time/real-day.ts — A day text as a date, or null when the calendar has no such day
src/lib/time/real-day.test.ts — Tests for days that do not exist
src/lib/time/format-money-cents.ts — Formats integer cents as money, e.g. S$1,200.00
src/lib/time/format-relative-date-time.ts — List and audit date and time, always absolute: "25 Nov 2026, 11:24"
src/lib/time/format-relative-date.ts — List date, always absolute: "25 Nov 2026"
src/lib/time/format-types.ts — Type for Singapore date and time parts
src/lib/time/format.test.ts — Tests for formatting
src/lib/time/format.ts — Singapore date, datetime, relative date and SGD formatting
src/lib/time/group-thousands.ts — Adds thousands separators to a number
src/lib/time/pad-2.ts — Pads a number to two digits
src/lib/time/relative-date.test.ts — Tests for the relative date formats
src/lib/time/singapore-parts.ts — Calendar and clock fields of a moment in Singapore time
src/lib/time/is-real-day-key.test.ts — Tests for isRealDayKey
src/lib/time/is-real-day-key.ts — True for a calendar day written YYYY-MM-DD that exists (2026-02-30 and 2026-13-01 do not)
src/lib/time/format-day-key.test.ts — Tests for the shared formatDayKey
src/lib/time/format-day-key.ts — Shared formatDayKey (day key to "25 Nov 2026", empty for null)
src/lib/time/format-time-text.test.ts — Tests for formatTimeText
src/lib/time/format-time-text.ts — A time of day as it reads in a sentence ("2:30 pm"), whichever way it was typed
src/lib/time/ms-constants.ts — Shared MINUTE_MS, HOUR_MS, DAY_MS constants
src/lib/time/format-money-decimal.test.ts — Tests for formatMoneyDecimal
src/lib/time/format-money-decimal.ts — A decimal amount kept as text as money: S$1.00, S$0.0125
src/lib/time/month-names.ts — Month names and short names to month numbers, for typed dates
src/lib/time/asks-past-or-future-day.ts — Whether a date question's words ask for a past or future day (birth, incorporation, passport, expiry, year end)
src/lib/time/asks-past-or-future-day.test.ts — Tests for asksPastOrFutureDay
src/lib/time/parse-date-input.test.ts — Tests for parseDateInput and parseTimeInput
src/lib/time/parse-date-input.ts — Reads a typed date (1 Dec 2026, 01/12/2026, 2026-12-01; day first) as a YYYY-MM-DD day key, or null
src/lib/time/parse-time-input.ts — Reads a typed time of day (14:05, 2.05pm) as 24-hour HH:mm, or null
src/lib/time/singapore-local-moment.test.ts — Checks a moment is written as Singapore wall time, across a day boundary
src/lib/time/singapore-local-moment.ts — A moment as Singapore wall-clock text "YYYY-MM-DDTHH:mm", the shape the date and time box takes
src/lib/time/is-time-key.ts — True for a template placeholder key that asks for a time of day (agm_time, meeting.time).
src/lib/time/parse-time-input.test.ts — Tests reading a typed time of day: 14:00, 10:30am, 10.00 a.m., 1400 hrs and what is refused.
src/lib/time/time-key-problem.ts — Says in plain words when a value typed in a time box is not a time of day (null when fine or blank).
src/lib/time/time-key-problem.test.ts — Tests which keys are time boxes and which typed values are refused there.
src/lib/time/time-message.ts — TIME_MESSAGE: the one "Enter a time like 14:30 or 2:30pm." line for every time box
src/lib/validation/date-message.ts — REAL_DATE_MESSAGE: the one "Enter a real date, like 15 Mar 2027." line
src/lib/validation/day-key-of.ts — A day field for rates, billing and the calendar: one message per problem, never throws

## src/lib/validation
src/lib/validation/internal-id.test.ts — Tests the internal ID rule and its plain message
src/lib/validation/internal-id.ts — schema for an ID another system chose, refused without naming the field or length (client-safe)
src/lib/validation/parse-or-throw.ts — Zod parse that throws ValidationError
src/lib/validation/company-id-pattern.ts — COMPANY_ID_PATTERN: default ids and imported UUID ids

## src/lib/verify

## src/lib/workspace
src/lib/workspace/first-active-ctx.ts — Oldest ACTIVE membership as Ctx
src/lib/workspace/get-esigning-cc-emails.ts — reads the addresses that always get a copy of a new envelope
src/lib/workspace/last-used-ctx.ts — The workspace the person used last (from their newest sessions) as Ctx, else the oldest active one
src/lib/workspace/is-workspace-member.ts — True when a user is an active member of the caller's workspace (owner checks in services)
src/lib/workspace/list-workspace-members.ts — Active members of the caller's workspace, sorted by name (owner pickers)
src/lib/workspace/list-workspaces-for-user.ts — Workspaces a user belongs to
src/lib/workspace/load-user-emails.test.ts — Tests the email loader is limited to the workspace and selects only id and email
src/lib/workspace/load-user-emails.ts — Loads email addresses for user ids who are members of the workspace
src/lib/workspace/load-user-names.ts — Loads display names for user ids who are members of the workspace
src/lib/workspace/load-active-member-email.ts — The account email of an active member, or null
src/lib/workspace/switch-workspace.ts — Moves session to another workspace, audited (a Microsoft session only into a workspace with Microsoft sign-in on)
src/lib/workspace/list-active-workspace-ids.ts — Ids of all ACTIVE workspaces, for background jobs
src/lib/workspace/write-esigning-cc-emails.ts — saves the always-CC list, made from the stored one under a row lock, with its audit entry in one transaction

## src
src/middleware.test.ts — Tests for middleware
src/middleware.ts — See Middleware

## src/lib/labels
src/lib/labels/finalise-spelling.test.ts — Tests that finalise is spelled one way in everything a person reads
src/lib/labels/audit-action-tone.test.ts — Tests for audit-action-tone
src/lib/labels/audit-action-tone.ts — Pill colour for an audit action (shared by company and contact history); a voided envelope is grey
src/lib/labels/audit-action-word.test.ts — tests for it
src/lib/labels/audit-action-word.ts — one-word audit pill verb in plain words with a capital ("Added", "Viewed"; a shown signing link reads "Shown")
src/lib/labels/audit-channel-label.test.ts — Tests for audit-channel-label
src/lib/labels/audit-channel-label.ts — Readable name for the channel an audit entry came through (the E-signing or Forms area names only a portal change)
src/lib/labels/channel-label.test.ts — Tests for channel-label
src/lib/labels/channel-label.ts — Readable label for a communication channel key
src/lib/labels/direction-label.test.ts — Tests for direction-label
src/lib/labels/direction-label.ts — Readable label for a communication direction key
src/lib/labels/end-sentence.ts — A text with a full stop at its end, and never two after a name such as "Pte. Ltd."
src/lib/labels/end-sentence.test.ts — Tests that a sentence ending in a company's name has one full stop
src/lib/labels/date-text.test.ts — Tests for date-text
src/lib/labels/date-text.ts — Date as "25 Nov 2026", or "Not set" when missing
src/lib/labels/envelope-reference.ts — short staff reference from the envelope id
src/lib/labels/fye-label.test.ts — Tests for fye-label
src/lib/labels/fye-label.ts — Financial year end as "31 Dec", or null when not set
src/lib/labels/humanize-enum.test.ts — Tests for humanize-enum
src/lib/labels/humanize-enum.ts — Turns an enum value into readable text, keeping acronyms upper case
src/lib/labels/name-from-email.ts — a display name from an email address
src/lib/labels/join-names.ts — Names in a sentence: "A, B and C"
src/lib/labels/risk-label.test.ts — Tests for risk-label
src/lib/labels/risk-label.ts — Readable name for a risk rating
src/lib/labels/risk-text.test.ts — Tests for risk-text
src/lib/labels/risk-text.ts — Text for the risk pill ("High risk", "Not rated")
src/lib/labels/risk-assessment-text.test.ts — Tests for risk-assessment-text
src/lib/labels/risk-assessment-text.ts — Text for the client head's Risk assessment fact ("Not assessed", "High risk")
src/lib/labels/risk-tone.test.ts — Tests for risk-tone
src/lib/labels/risk-tone.ts — Pill colour for a risk rating
src/lib/labels/is-not-yet-incorporated.test.ts — Tests for isNotYetIncorporated
src/lib/labels/is-not-yet-incorporated.ts — True when a company's incorporation date is after today in Singapore (a label only; the stored status is not changed)
src/lib/labels/short-company-name.test.ts — Tests for shortCompanyName
src/lib/labels/short-company-name.ts — A company name for lists and pickers without the legal suffix (Pte. Ltd., Limited, LLP, Sdn. Bhd.); detail pages keep the full name
src/lib/labels/ssic-line.test.ts — Tests for ssic-line
src/lib/labels/ssic-line.ts — A labelled SSIC line such as "Primary · 73100 Advertising activities"
src/lib/labels/stage-label.test.ts — Tests for stage-label
src/lib/labels/stage-label.ts — Readable name for a company lifecycle stage
src/lib/labels/stage-tone.test.ts — Tests for stage-tone
src/lib/labels/stage-tone.ts — Pill colour for a company lifecycle stage
src/lib/labels/dead-link-text.ts — One title and one sentence for every dead client link
src/lib/labels/shown-code.test.ts — Tests for shownCode
src/lib/labels/shown-code.ts — A stored code or name as a person reads it: PARTIAL reads SECTION
src/lib/labels/plain-audit-summary.test.ts — Tests for it
src/lib/labels/plain-audit-summary.ts — Turns audit summaries like "2 field(s)" and "to SHARE_LINK" into plain English, and rewrites old codes only in the fixed places services wrote them; an old "Copied the signing link" reads as shown to staff
src/lib/labels/code-in-sentence.ts — A code as words inside a sentence (lower case, acronyms kept)
src/lib/labels/code-label-map.ts — Plain words for codes humanizeEnum would read wrongly, and stored single-word codes
src/lib/labels/code-label.test.ts — Tests for codeLabel, including every database enum value
src/lib/labels/code-label.ts — Plain words for any ALL_CAPS code (the one label map); other text is returned as it is
src/lib/labels/is-code-file-name.ts — true for a file name that is only a machine code (a uuid or hex string)
src/lib/labels/is-code-file-name.test.ts — tests for isCodeFileName
src/lib/labels/readable-file-name.ts — the name a list shows for a file: a code-like name shows the original upload name when that is real, else category, company and date
src/lib/labels/readable-file-name.test.ts — tests for readableFileName
src/lib/labels/readable-envelope-title.ts — the title a screen shows for an envelope: a code-like or placeholder title reads as its first document (ID numbers masked, "and N more"), else envelope, company and date
src/lib/labels/readable-envelope-title.test.ts — tests for readableEnvelopeTitle
src/lib/labels/is-stand-in-envelope-title.ts — true for an envelope title that is only a code or the "New envelope" placeholder
src/lib/labels/is-stand-in-envelope-title.test.ts — tests for isStandInEnvelopeTitle
src/lib/labels/count-noun.ts — "1 document" / "2 documents": a count with its noun in the right form
src/lib/labels/count-noun.test.ts — tests for countNoun
src/lib/labels/new-form-responses-label.ts — What the unreviewed form-response count stands for, for the Forms badge and pill
src/lib/labels/new-form-responses-label.test.ts — Tests for newFormResponsesLabel
src/lib/labels/billing-period-label.test.ts — Test: billing period keys read as words
src/lib/labels/billing-period-label.ts — A billing period key as words ("2026-03" is "Mar 2026")
src/lib/labels/no-history-text.test.ts — Tests for no-history-text
src/lib/labels/no-history-text.ts — what an empty history says (history before an import is not available)

## src/lib/url
src/lib/url/first-param.test.ts — Tests for first-param
src/lib/url/first-param.ts — First value of a query parameter that may repeat
src/lib/url/read-page.test.ts — Unit test for readPage
src/lib/url/read-page.ts — Reads ?page= as a whole number from 1, otherwise 1

## src/lib/deadlines
src/lib/deadlines/add-business-days.ts — Moves by business days in either direction
src/lib/deadlines/add-calendar-days.ts — Adds calendar days to a YYYY-MM-DD date key
src/lib/deadlines/add-months-clamped.ts — Adds calendar months, clamping the day to the target month (31 Jan + 1 month = 28/29 Feb)
src/lib/deadlines/add-months-month-end.ts — For statutory rules where a month-end source means the end of the target month (IRAS ECI:
src/lib/deadlines/add-months-utc.ts — Adds whole months to a stored date-only value, keeping the day or the last day of a shorter month
src/lib/deadlines/add-months.test.ts — Tests for addMonthsClamped
src/lib/deadlines/add-stored-days.ts — Adds whole days to a stored date-only value (UTC midnight)
src/lib/deadlines/adjust-to-business-day.test.ts — Tests for adjustToBusinessDay
src/lib/deadlines/adjust-to-business-day.ts — Moves a day that falls on a weekend or holiday to a business day
src/lib/deadlines/align-annual-landmark.ts — Places a recurring month/day landmark (for example a financial year end) on the first
src/lib/deadlines/apply-business-day-adjustment.ts — Moves a date onto a business day when it falls on a weekend or holiday
src/lib/deadlines/apply-offset.ts — Moves a date by calendar or business days
src/lib/deadlines/assert-applicability-supported.ts — The engine receives no company facts, so only an unconditional applicability (no conditions) is
src/lib/deadlines/assert-business-day-ordinal.ts — Throws when a business-day ordinal is not a valid non-zero integer
src/lib/deadlines/assert-integer.ts — Throws when a value is not an integer
src/lib/deadlines/base-of-source.ts — The date an operation starts from: its source, or the cycle start when it has none
src/lib/deadlines/build-engine-context.ts — The evaluation context for one cycle
src/lib/deadlines/business-day-from-end.ts — The ordinal-th business day on or before the period end, within the period (1 = last)
src/lib/deadlines/business-day-from-start.ts — The ordinal-th business day on or after the period start, within the period (1 = first)
src/lib/deadlines/company-date.ts — A date held on the company record, for the cycle being evaluated
src/lib/deadlines/compare-date-only.ts — Returns a negative number, zero or a positive number
src/lib/deadlines/compute-occurrence-dates.test.ts — Tests for computeOccurrenceDates: Singapore statutory presets
src/lib/deadlines/compute-occurrence-dates.ts — The deadline date engine
src/lib/deadlines/date-expression-schema.test.ts — Tests for milestoneExpressionSchema
src/lib/deadlines/date-expression-schema.ts — The stored date-expression language (DeadlineMilestoneTemplate.dateExpression)
src/lib/deadlines/date-only-from-utc.ts — Reads a UTC-backed Date as a calendar date
src/lib/deadlines/day-key-to-db-date.ts — A "YYYY-MM-DD" day as the UTC midnight Prisma stores for a @db.Date column
src/lib/deadlines/day-of-month.ts — The given day in the month of the date, clamped to the month length
src/lib/deadlines/days-between.ts — Whole calendar days from one date to another (negative when "to" is earlier)
src/lib/deadlines/days-in-month.ts — month is 1-based (1 = January)
src/lib/deadlines/deadline-needs-check.ts — whether a deadline's date still needs checking (unconfirmed filing status or provisional period)
src/lib/deadlines/deadline-needs-check.test.ts — unit tests for deadlineNeedsCheck
src/lib/deadlines/deadline-next-action.ts — The next step on a deadline: check the period, record or waive, confirm that the client or an outside firm filed it, or file it
src/lib/deadlines/deadline-next-action.test.ts — Tests the next step for each flag and filer, and their precedence
src/lib/deadlines/filed-by-note.ts — The stored proof note of a filing, led by "Filed by the client" or "an outside firm" when we did not file it
src/lib/deadlines/filed-by-note.test.ts — Tests the proof note for each filer, with and without a note
src/lib/deadlines/earliest-date.ts — The earliest of one or more dates
src/lib/deadlines/evaluate-coalesce.ts — COALESCE returns the first candidate that has every input it needs, and reports the last missing input when none does
src/lib/deadlines/evaluate-date-expression.ts — Evaluates one stored expression for the current cycle
src/lib/deadlines/evaluate-fixed-date.ts — Fixed calendar dates
src/lib/deadlines/evaluate-milestone.ts — Resolves one milestone for the current cycle, once
src/lib/deadlines/evaluate-operation.ts — Date arithmetic
src/lib/deadlines/evaluate-source.ts — Resolves a date source to a calendar date for the cycle being evaluated
src/lib/deadlines/fixed-date-from-source-year.ts — A fixed calendar date in the source date's year plus an offset
src/lib/deadlines/format-date-only.ts — Formats year, month and day as a YYYY-MM-DD key
src/lib/deadlines/holiday-set.ts — Holidays as Singapore calendar dates, for fast lookup
src/lib/deadlines/invalid-date-only-error.ts — Builds the validation error for a bad YYYY-MM-DD date
src/lib/deadlines/is-business-day.test.ts — Tests for isBusinessDay
src/lib/deadlines/is-business-day.ts — The one business-day test
src/lib/deadlines/missing-deadline-input-error.ts — Raised when an expression needs a value the caller did not supply
src/lib/deadlines/next-business-day.test.ts — Tests for nextBusinessDay
src/lib/deadlines/next-business-day.ts — Longest run of non-business days the search walks
src/lib/deadlines/no-owner.ts — The ownerId value for deadlines with no monitoring owner and no client owner
src/lib/deadlines/normalize-milestone.ts — Parses one stored milestone
src/lib/deadlines/normalize-milestones.ts — Parses every milestone of a version
src/lib/deadlines/occurrence-for-cycle.ts — One occurrence per cycle
src/lib/deadlines/obligation-period.test.ts — Tests for the obligation period input and weekend days of the date engine
src/lib/deadlines/parameter-date.ts — A rule parameter read as a YYYY-MM-DD date
src/lib/deadlines/parse-date-only.ts — Validates a YYYY-MM-DD string as a real Gregorian date and returns its parts
src/lib/deadlines/period-step-months.ts — Months between the starts of consecutive cycles
src/lib/deadlines/periods/spans-overlap.ts — True when two inclusive date spans share a day
src/lib/deadlines/periods/plan-obligation-periods.ts — Groups financial periods into obligation periods by financial period or year of assessment
src/lib/deadlines/periods/plan-obligation-periods.test.ts — Tests for planObligationPeriods
src/lib/deadlines/periods/plan-financial-periods.ts — Plans financial periods from confirmed periods, the year end and the incorporation date (ported from Oakcloud)
src/lib/deadlines/periods/plan-financial-periods.test.ts — Tests for planFinancialPeriods
src/lib/deadlines/periods/period-types.ts — Types for financial periods and obligation periods
src/lib/deadlines/periods/period-keys.test.ts — Tests for the FY and YA period keys
src/lib/deadlines/periods/obligation-basis-for-expressions.ts — The obligation basis (financial period, year of assessment or none) a rule's date expressions need
src/lib/deadlines/periods/obligation-basis-for-expressions.test.ts — Tests for obligationBasisForExpressions
src/lib/deadlines/periods/normal-year-of-assessment.ts — Year of assessment for a period end: the following year
src/lib/deadlines/periods/normal-year-of-assessment.test.ts — Tests for normalYearOfAssessment
src/lib/deadlines/periods/is-valid-fye.ts — True when a month and day form a usable financial year end
src/lib/deadlines/periods/financial-year-end-in-year.ts — The financial year end date in a given year, clamping 29 Feb to the month end
src/lib/deadlines/periods/financial-year-end-in-year.test.ts — Tests for financialYearEndInYear
src/lib/deadlines/periods/financial-period-key.ts — Period key for a financial period (FY2026-05-31)
src/lib/deadlines/periods/expression-uses.ts — Bounded walk that tests whether any node of a date expression tree matches a predicate
src/lib/deadlines/periods/assessment-year-key.ts — Period key for a year of assessment (YA2027)
src/lib/deadlines/previous-business-day.test.ts — Tests for previousBusinessDay
src/lib/deadlines/previous-business-day.ts — Longest run of non-business days the search walks
src/lib/deadlines/recurrence-schema.ts — Stored rule recurrence (DeadlineRuleVersion.recurrence)
src/lib/deadlines/resolve-cycles.test.ts — Tests for resolveCycles
src/lib/deadlines/resolve-cycles.ts — Splits the requested range into cycles that start on the range start and step by the recurrence
src/lib/deadlines/resolve-integer-operand.ts — A literal integer, or an INTEGER parameter supplied by the caller
src/lib/deadlines/sg-public-holidays.test.ts — Tests for SG_PUBLIC_HOLIDAYS
src/lib/deadlines/sg-public-holidays.ts — Singapore public holidays for 2026 and 2027, as MOM publishes them (mom.gov.sg/employment-practices/public-holidays, read 26 Nov 2026)
src/lib/deadlines/sg-today.ts — Today in Singapore, in the stored date-only convention
src/lib/deadlines/shift-day-key.ts — Moves a "YYYY-MM-DD" day by whole calendar days
src/lib/deadlines/singapore-day-key.ts — The Singapore calendar day of a moment, as "YYYY-MM-DD"
src/lib/deadlines/singapore-midnight.ts — The instant of midnight in Singapore on a calendar date (16:00 UTC the previous day)
src/lib/deadlines/singapore-offset-ms.ts — Singapore has no daylight saving time, so a fixed +08:00 offset is exact
src/lib/deadlines/singapore-time.test.ts — Tests for Singapore date conversion
src/lib/deadlines/stored-day-key.ts — "YYYY-MM-DD" for a stored date-only value (UTC midnight, the @db.Date convention)
src/lib/deadlines/to-sg-midnight.ts — A stored day (UTC midnight) to Singapore midnight of the same calendar day, the form the date engine takes
src/lib/deadlines/to-stored-date.ts — The stored value of an instant's Singapore calendar day: UTC midnight of that day (the @db.Date convention)
src/lib/deadlines/types.ts — Shared contract for the deadline date engine (see docs/CONTRACTS.md and the P2 brief)
src/lib/deadlines/utc-date.ts — Builds a UTC Date from calendar parts

## src/lib/deadlines/presets
src/lib/deadlines/presets/deadline-rule-presets.ts — The reviewed statutory presets, keyed by their stable rule code
src/lib/deadlines/presets/find-rule-preset.ts — Finds a built-in rule preset by code
src/lib/deadlines/presets/preset-sg-agm.ts — ACRA AGM for non-listed companies: within six months after the FYE
src/lib/deadlines/presets/preset-sg-annual-return.ts — ACRA annual return for non-listed companies: within seven months after the FYE
src/lib/deadlines/presets/preset-sg-eci.ts — IRAS ECI: within three months after the financial year ends; month-end FYE is last day of 3rd month
src/lib/deadlines/presets/preset-sg-form-c.ts — IRAS Form C / C-S / C-S (Lite): 30 November of the Year of Assessment
src/lib/deadlines/presets/preset-types.ts — A rule definition as stored: a version's recurrence, applicability, parameters and milestones
src/lib/deadlines/presets/shared-definition-parts.ts — Shared pieces of the statutory presets
src/lib/deadlines/is-worked-on-deadline.test.ts — Unit test for the worked-on check
src/lib/deadlines/is-worked-on-deadline.ts — Pure check for a worked-on deadline (override, notes, linked task)

## src/lib/proposals
src/lib/proposals/is-proposed.ts — True when the write was sent for approval instead of being applied
src/lib/proposals/write-result.ts — What a write service returns when it can either apply the change or only propose it (agents never change client data directly)
src/lib/proposals/is-proposed.test.ts — Tests for isProposed

## Phase 3: documents (vault, requests, templates, generation)

src/lib/jobs/jobs/document-request-reminders.ts — reminder job (registered at 15 9 * * *)
src/lib/jobs/jobs/billing-reconcile.ts — nightly billing reconcile job (registered at 23 3 * * *)
src/lib/jobs/jobs/forms-cleanup.ts — purges expired form drafts and orphan form uploads, and their stored files.
src/lib/jobs/jobs/bin-purge.ts — 30-day bin purge job per workspace (registered at 27 4 * * *)
src/lib/jobs/jobs/workspace-backups.ts — Job: runs every workspace backup schedule that is due (every 15 minutes)
src/lib/pdf/band-room.ts — How much of the page a letterhead band needs, in millimetres from the edge
src/lib/pdf/break-long-words.ts — Runs in the printing browser: lets long words (addresses, references; never a number, date or ID) without room in their column go on in the next line, and a table in a clause be as wide as its room, so that the page is not printed smaller
src/lib/pdf/long-tables.test.ts — Tests with the real Chrome that a table of some hundred rows is laid out a few times, not once for each row
src/lib/pdf/long-words.test.ts — Tests with the real Chrome that a value too long for its place never prints the whole document smaller, and that nothing else breaks
src/lib/pdf/chrome-path.test.ts — tests for chrome path
src/lib/pdf/chrome-path.ts — Chromium binary used by puppeteer-core for HTML to PDF. OAK_CHROME overrides the default install path
src/lib/pdf/convert-docx-to-pdf.test.ts — Tests for convertDocxToPdf
src/lib/pdf/convert-docx-to-pdf.ts — Turns a Word file into a PDF with LibreOffice (OAK_SOFFICE overrides the "soffice" command). "unavailable" means LibreOffice is not installed, which is not an error: the document stays Word-only. A conversion that was started and failed throws.
src/lib/pdf/hold-cell-ends.ts — Runs in the printing browser: keeps the space under the last line of a table row on the page of that line, as Word does
src/lib/pdf/keep-headings.ts — Runs in the printing browser and on the sheets: keeps each heading on the page of the first lines after it
src/lib/pdf/set-headings.ts — Does that for a printable page before it prints, but for one from before the bundled font
src/lib/pdf/html-band.ts — One running band (header or footer) for Chromium's header and footer templates, in line with the text, or where it stood on older documents
src/lib/pdf/html-to-pdf.test.ts — tests: Smoke test: needs a Chromium binary (OAK_CHROME or the default path). Skipped when it is not there
src/lib/pdf/html-to-pdf.ts — Millimetres
src/lib/pdf/open-plain-page.ts — An empty page for a plain document or letterhead: no scripts, and nothing fetched but data: URLs
src/lib/pdf/embed-page-font.ts — Puts the bundled Gelasio files into a page for the printer
src/lib/templates/empty-details/empty-details.test.ts — What an empty detail of a listed person prints, what keeps a document from being finalised and what is only told, in a template made from a Word file and in any other
src/lib/templates/empty-details/hides-empty-details.ts — Whether a template says that a detail a listed person does not have prints nothing, as one made from a Word file does
src/lib/templates/empty-details/is-empty-inside.ts — Whether the printed inside of a paragraph shows nothing; underlined spaces are a line to sign on
src/lib/templates/empty-details/is-told-when-empty.ts — Whether an empty detail of a listed person that prints nothing is told as left blank
src/lib/templates/empty-details/may-be-empty.ts — Whether a field about an entry of a list may be empty where empty details print nothing: any detail Oakportal knows but the name, a question about each person, and one of the two parts of a resolution
src/lib/templates/text-align-of.ts — A block's text alignment, or null
src/lib/templates/block-style.ts — Inline style of a printed block: alignment, indent under a number, page break
src/lib/templates/first-printed-block.ts — The block that opens a section on paper and carries its page break
src/lib/templates/page-font-of.ts — The font a printable page was made with, read from its styles
src/lib/templates/page-font-of.test.ts — Tests that new documents print in the bundled font and older ones keep theirs
src/lib/templates/apply-marks.ts — Wraps already-escaped inline HTML in the tags for its marks, first mark outermost
src/lib/templates/block-line.ts — The trimmed text of a paragraph, used to recognise whole-line tokens. Other blocks give ""
src/lib/templates/block-look/block-look-kinds.ts — Which nodes of the editor can have a look, and of what kind
src/lib/templates/block-look/block-look-of.ts — The look a node has of its own, or null
src/lib/templates/block-look/block-look-schemas.ts — What a look of each kind may hold when it is saved: lengths within limits, in steps of a twentieth of a point, and lines of the lists
src/lib/templates/block-look/block-look-types.ts — How a paragraph, list, table, cell or tab is set where it differs from its page, kept as attrs.look
src/lib/templates/block-look/block-look.test.ts — Looks come back from their marker as they were, and nothing else is read or saved
src/lib/templates/block-look/cell-page-css.ts — The rules of a page whose tables print to the point as in Word; nothing for a page without one
src/lib/templates/block-look/cell-page-css.test.ts — Tests that only a page with cells that print to the point gets their rules
src/lib/templates/block-look/clean-cell-spans.ts — How far a cell reaches over columns and rows, kept only for a cell with a look of its own: pages from before there were looks never kept it, and print as they did
src/lib/templates/block-look/clean-look-style.ts — A style attribute for the HTML cleaner: of a look only its marker stays, and only when it means one
src/lib/templates/block-look/drop-empty-looks.ts — Stored JSON without the empty look (null) an editor writes on every paragraph, table and cell, so a text nobody gave one is stored as it always was
src/lib/templates/block-look/find-look-problem.ts — Why the looks on one node of editor JSON cannot be saved, or null: the spacing and lines of a paragraph, table or cell, and how a field prints
src/lib/templates/block-look/list-page-css.ts — The rules that draw the bullet or number of a list with a place of its own (look-css.ts), as far before its words as it says
src/lib/templates/block-look/look-css.ts — The CSS a look prints with, property by property
src/lib/templates/block-look/look-style.ts — The name of the CSS property that carries a look
src/lib/templates/block-look/points-schema.ts — A length in points within limits, in the steps Word stores (a twentieth of a point)
src/lib/templates/block-look/read-look-marker.ts — The look a marker (write-look-marker.ts) means, or null for anything that is not exactly one
src/lib/templates/block-look/renew-cuts.ts — Gives tables that were cut in pieces numbers of their own, so that two of them are never joined
src/lib/templates/block-look/rewrite-look-styles.ts — Cleaned HTML with the CSS of each look beside its marker again
src/lib/templates/block-look/round-points.ts — A length in points in the steps Word stores, a twentieth of a point
src/lib/templates/block-look/settle-cut-tables.test.ts — Which piece of a cut table has the frame
src/lib/templates/block-look/settle-cut-tables.ts — Joins the pieces of a table that was cut at rows that come and go: the frame goes to the first and last piece that print
src/lib/templates/block-look/cut-table-goes-on.ts — Which pieces of a cut table without widths print as rows of the one above
src/lib/templates/block-look/join-cut-tables.ts — Puts the rows of those pieces in the table above, in the printed HTML
src/lib/templates/block-look/join-repeated-tables.ts — Marks the tables made in the editor that a repeated section prints as more rows of the table above
src/lib/templates/block-look/join-repeated-tables.test.ts — Which of them join and which stay apart, in a template as in a document
src/lib/templates/block-look/settle-meetings.test.ts — What two paragraphs do to each other where they meet: one style, older files, the same lines, the end of a list
src/lib/templates/block-look/settle-meetings.ts — The space and lines between two paragraphs that meet when a document prints, as Word sets them
src/lib/templates/block-look/tab-stop-limits.ts — Where a tab stop can stand and how many a paragraph can have
src/lib/templates/block-look/split-look-style.ts — A style attribute taken apart: the look its marker means, and the rest without the CSS that was made from it
src/lib/templates/block-look/write-look-marker.ts — A look in the one line that a printed page carries of it (look-style.ts): "paragraph before=6 under=single_0.5_1"
src/lib/templates/block-text.ts — The plain text under a node. A hard break counts as a newline
src/lib/templates/build-snapshot-data.test.ts — tests for build snapshot data
src/lib/templates/build-snapshot-data.ts — The data a template is filled with, from plain snapshots. Keys match PLACEHOLDER_CATALOGUE and
src/lib/templates/company-detail-data.ts — GST, activity, auditor, address in parts, first year end, share classes and one year's directors' fees as template values
src/lib/templates/company-detail-data.test.ts — Tests: another year's directors' fees are never used
src/lib/templates/build-template-data-types.ts — Plain snapshots of what a template can show. Filled from the database by the server layer
src/lib/templates/collect-text-blocks.ts — The text of every block that holds inline content, so a token is never split across blocks
src/lib/templates/date-text.ts — "25 Nov 2026" in Singapore time, or null when there is no date
src/lib/templates/empty-template-doc.ts — The document a new template starts with: one empty paragraph
src/lib/templates/escape-html.ts — Escapes text for HTML content and attribute values
src/lib/templates/name-missing-fields.ts — A preview with each gap under its plain name instead of its code
src/lib/templates/name-missing-fields.test.ts — Tests that only gaps are renamed, and that a preview tells the looks of one date apart
src/lib/templates/drop-doubled-stop.test.ts — Tests for dropDoubledStop
src/lib/templates/drop-doubled-stop.ts — Drops a value's closing full stop when the sentence's own full stop follows, so no ".." prints
src/lib/templates/fill-tokens-doubled-stop.test.ts — Tests: HTML fill prints one full stop
src/lib/templates/expand-blocks.ts — Expands section references and repeat blocks into the blocks that will be rendered
src/lib/templates/expand-partial.ts — The blocks of a section, expanded in the current scope. A missing or self-referencing section becomes a notice
src/lib/templates/expand-repeat.test.ts — tests for expand repeat
src/lib/templates/expand-repeat.ts — The body of a repeat block, once per item of the list, with the item bound to the alias. An empty
src/lib/templates/extract-placeholders.test.ts — tests for extract placeholders
src/lib/templates/extract-placeholders.ts — Tokens in one piece of text, without repeats. Section references come first
src/lib/templates/fill-sanitised-html-tokens.test.ts — Tests for filling stored HTML: escaping, missing values, values never entering links or attributes
src/lib/templates/fill-sanitised-html-tokens.ts — Fills {{field}} tokens in the text of already-sanitised stored template HTML (never inside tags), for templates with no editor JSON
src/lib/templates/fill-tokens.ts — Escapes the text and fills in its field tokens. A missing value shows the token in a marker
src/lib/templates/financial-year-end-text.ts — "31 Dec" from the stored day and month, or null when either is missing
src/lib/templates/find-each-close.ts — Index of the {{/each}} that closes the repeat block opened at 'from', or -1. Nested repeats are skipped
src/lib/templates/format-officer-role.ts — "Managing director" from "MANAGING_DIRECTOR"
src/lib/templates/format-token-value.ts — Text for a resolved value. Null means the value is missing, so the renderer shows a marker
src/lib/templates/has-own.ts — True when the object has the key as its own property (not inherited)
src/lib/templates/image-data-uri.ts — A data URI for embedding an image in HTML that is printed by the PDF renderer
src/lib/templates/is-blank-html.test.ts — Tests for blank-page detection, non-breaking spaces and the Word template notice
src/lib/templates/is-blank-html.ts — True when HTML would print as an empty page: no text, picture, rule or table, ignoring the Oakcloud Word notice
src/lib/templates/is-blank-block.ts — True for an empty paragraph
src/lib/templates/render-section-ref.ts — A reference printed as its section's number, else its name, or a marked note when that is off or deleted
src/lib/templates/numbering/number-document.ts — Works out every number of a document: sections 1, 2; clauses 1.1; then (a), (i), (A). Used by print and editor
src/lib/templates/numbering/number-clauses.ts — Numbers the items of one list as clauses, level by level
src/lib/templates/numbering/number-holder.ts — The block that shows a section's number: first heading, else first paragraph with text
src/lib/templates/numbering/numbering-types.ts — Types of the parts to number and the numbers found
src/lib/templates/numbering/clause-label.ts — The label of a clause from its section, depth and place
src/lib/templates/numbering/letter-label.ts — a, b, … z, aa
src/lib/templates/numbering/roman-label.ts — i, ii, iii, iv
src/lib/templates/numbering/number-styles.ts — The indent step and the style of a number, shared by print, cleaner and editor
src/lib/templates/numbering/number-text.ts — The number as text before a block's words
src/lib/templates/numbering/hangs-number.ts — Whether a number stands in its own column (not in centred or right-aligned text)
src/lib/templates/numbering/dead-ref-text.ts — What stands in the text for a reference to a section the document does not have
src/lib/templates/numbering/find-dead-refs.test.ts — Unit test: also reads marks nested thousands deep.
src/lib/templates/numbering/find-dead-refs.ts — Finds those references in a document's printed HTML
src/lib/templates/numbering/dead-refs-text.ts — Says how many references point to a missing section, for a made document and a refused finalise
src/lib/templates/numbering/numbering.invariants.test.ts — Property tests: no gaps, references show their target's number, dead ones are found, a save keeps it all
src/lib/templates/clause-line.ts — The line that prints a library section
src/lib/templates/clauses-within.ts — The library sections a template prints, also those inside other sections
src/lib/templates/is-masked-id.ts — True for a masked ID number as maskedId writes it
src/lib/templates/is-company-derived-key.ts — True for placeholder keys the system fills (the catalogue groups and the repeat items), so a batch never asks for them
src/lib/templates/is-oak-doc-template.test.ts — Tests for recognising Oakcloud Word templates
src/lib/templates/is-oak-doc-template.ts — True for a template imported from Oakcloud as a Word file (editor JSON holds an oakDoc record)
src/lib/templates/is-tiptap-node.ts — True for a plain object with a string type, which is all the renderer needs to walk it
src/lib/templates/letterhead-band.test.ts — Tests that a letterhead band never prints a picture without a real source
src/lib/templates/letterhead-band.ts — One band of the letterhead: the image, then the sanitized text. Images must already be data URIs
src/lib/templates/letterhead-chrome.ts — The header and footer HTML the PDF renderer repeats on every page. Empty bands are ""
src/lib/templates/lookup-path.ts — Resolves a token path against the scope. A first segment that names a repeat alias
src/lib/templates/masked-id.ts — The ID number as shown in documents: the stored prefix, masked dots and the last four characters
src/lib/templates/notice-block.ts — A paragraph that shows a notice instead of content, such as a missing section
src/lib/templates/oak-doc/agreement-term-text.ts — "1 year", "2 years", "18 months", as Oakcloud words an agreement's term. Blank when the months are not a whole number above zero.
src/lib/templates/oak-doc/apply-field-case.ts — A value printed in the case a field asks for: "TAN WEI JIE" as title case is "Tan Wei Jie".
src/lib/templates/oak-doc/build-oak-doc-address.ts — The company.address.* fields from the company's current registered address.
src/lib/templates/oak-doc/build-oak-doc-data.test.ts — Tests for buildOakDocValues, buildOakDocItems and dates, describeUnsupportedOakDocTags, Word template record
src/lib/templates/oak-doc/build-oak-doc-dates.ts — The calendar date behind each date field, so a control can print it in its own pattern.
src/lib/templates/oak-doc/build-oak-doc-items.ts — The people a Word template's repeating sections list: each current director and each current shareholder, with the fields Oakportal holds for them. Fields it does not hold (a shareholder's address, say) are left out, so their controls stay visible.
src/lib/templates/oak-doc/build-oak-doc-list-items.ts — The people of each contact, officer, signer and authorised-representative list in the template, by the list's tag. Contact lists (named or not) print the company's contacts; an officers list prints the current officers of its roles, each person once. Signers
src/lib/templates/oak-doc/build-oak-doc-values.ts — The printed value of each Oakcloud field tag, from the data Oakportal already collects: the company record and primary contact, the batch's typed values ("custom.<key>" tags, blank until answered), who generated the document, and whether more than one
src/lib/templates/oak-doc/build-resolution-nodes.ts — The paragraphs of the numbered resolutions: an optional bold subject, then each resolution as a bold "1.<tab>HEADING" line followed by its text (a blank line starts a paragraph, a single newline a line break).
src/lib/templates/oak-doc/check-xml-depth.ts — Refuses a Word XML part nested more than 1,000 elements deep, counting tags in the raw text (no parsing), so a file built to overflow the stack of anything that walks the tree is stopped first.
src/lib/templates/oak-doc/child-named.ts — The first direct child element with this name, if any.
src/lib/templates/oak-doc/clean-word-tables.ts — Makes the filled part valid Word: a table with no rows is removed, then every table cell gets the paragraph Word requires. (Filling can empty a cell by removing a condition block, or empty a table by removing every row.) Returns how many things it fixed.
src/lib/templates/oak-doc/compose-resolutions.ts — Replaces the numbered-resolutions slot (the block control tagged "resolution.items") with the resolutions typed in the wizard, as Oakcloud does: an optional bold subject, then each resolution as a bold "1.<tab>HEADING" line followed by its paragraphs. The
src/lib/templates/oak-doc/condition-tag.ts — The prefix of the tag on a condition block; the rest is the id of its definition in the file's custom properties.
src/lib/templates/oak-doc/decode-xml-part.ts — The text of an XML part as LibreOffice will read it, in the encoding it declares; one the server cannot decode is refused
src/lib/templates/oak-doc/decode-xml-text.ts — Plain text from raw XML text: the five named entities and numeric references.
src/lib/templates/oak-doc/describe-unsupported-oak-doc-tags.ts — What a Word template contains that Oakportal cannot fill: reusable sections, numbered resolutions, agreement services and fees, and lists of contacts or officers. Plain words, each once; empty when everything can be filled.
src/lib/templates/oak-doc/detach-node.ts — Takes a node out of its parent.
src/lib/templates/oak-doc/element-text.ts — The text of a content control or run: every w:t below it, joined, as plain text.
src/lib/templates/oak-doc/find-still-unfilled-tags.test.ts — Tests which edited fields still count as unfilled
src/lib/templates/oak-doc/find-still-unfilled-tags.ts — Which previously unfilled fields of a Word file are still unfilled after an edit, judged by their text
src/lib/templates/oak-doc/read-field-texts.ts — The text of every tagged content control of a Word file, and all of its text
src/lib/templates/oak-doc/escape-xml-text.ts — Text made safe to place inside an XML element: &, < and > escaped, and characters XML forbids dropped.
src/lib/templates/oak-doc/evaluate-condition.ts — Whether a condition holds for the values. "Has a value" is false for blank, "No", "0" and an amount of nothing such as "S$0.00".
src/lib/templates/oak-doc/fill-oak-doc.test.ts — Tests for fillOakDoc fields, fillOakDoc conditions, fillOakDoc repeating sections, scanOakDocTags
src/lib/templates/oak-doc/build-test-docx.ts — Builds a small Word file for tests
src/lib/templates/oak-doc/read-test-docx-part.ts — Reads one part of a test Word file as text
src/lib/templates/oak-doc/fill-oak-doc-doubled-stop.test.ts — Tests: a Word field value ending in "." before the sentence stop prints one stop
src/lib/templates/oak-doc/following-text.ts — The text after a field control in its paragraph
src/lib/templates/oak-doc/fill-oak-doc.ts — Fills an Oakcloud Word template the way Oakcloud does, in the same order: conditions on company fields, repeating sections (with the conditions on each item's own fields), leftover item conditions, then the plain fields, in the document, headers and footers.
src/lib/templates/oak-doc/find-descendants.ts — Every element named `name` (such as "w:sdt") below the root, in document order.
src/lib/templates/oak-doc/first-financial-year-end.ts — The first financial year end as "2026-12-31": the first year-end day on or after incorporation (a 29th to 31st in a shorter month falls on that month's last day). Null without an incorporation date or a valid year end.
src/lib/templates/oak-doc/format-letter-address.ts — "Sample Building\n123 Sample Street, #01-01\nSingapore 123456": a company's registered address laid out for a letter, from its parts. Null when there are no parts.
src/lib/templates/oak-doc/format-pattern-date.ts — A calendar date (YYYY-MM-DD) in a Word-style pattern: d, dd, do (3rd), M, MM, MMM, MMMM, yy, yyyy. The default is "1 Dec 2026".
src/lib/templates/oak-doc/hardening.test.ts — Tests for zip bombs, conditions on empty company details, valid Word after filling, conditions and sections in headers and footers, dates typed day first, weekday date patterns, own-property lookups, characters XML forbids
src/lib/templates/oak-doc/id-label.ts — The label for an ID number: "NRIC no.", "UEN"... from its recorded type; a company's without a type is a registration number.
src/lib/templates/oak-doc/is-item-field-tag.ts — A field of a repeating section's item (director.name, shareholder.numberOfShares): known only inside the section.
src/lib/templates/oak-doc/iso-from-text.ts — "2026-12-01" from "1 Dec 2026" (how the batch stores an agreement's dates), or null when the text is not a date.
src/lib/templates/oak-doc/lists-and-resolutions.test.ts — Tests for numbered resolutions, contact, officer, signer and representative lists, company address parts and company details, readiness text
src/lib/templates/oak-doc/move-edge-text.ts — Text typed right beside a field's {{tag}} token lands inside its control in the editor, and filling would overwrite it. This moves that text out of the control, into runs of its own either side (with the control's formatting), so it survives. Returns how
src/lib/templates/oak-doc/next-control-id.ts — One more than the highest content control id in the part, so copies can be given ids that are free.
src/lib/templates/oak-doc/oak-doc-scalar-sources.ts — Where each Oakcloud field tag takes its value from in the data Oakportal fills templates with (see build-snapshot-data.ts). A tag that is not listed has no source here: its control keeps its placeholder and the document lists it as missing.
src/lib/templates/oak-doc/oak-doc-types.ts — A parsed Word XML part: the XML declaration kept as written, and the tree. Text and attributes stay as raw XML (entities not decoded). What one condition block tests (stored in the file's custom properties).
src/lib/templates/oak-doc/officer-roles-for-tag.ts — The roles an officers list is limited to: "repeat.officers" is any role (empty list), "repeat.officers.secretary+ceo" those roles (as stored: SECRETARY, CEO). Null when the tag is not an officers list.
src/lib/templates/oak-doc/open-docx-zip.ts — Opens a Word file, refusing a zip bomb before anything is unpacked: at most 2,000 entries, 20 MB for any one XML part and 100 MB in all, judged from the sizes the zip declares. (Parts are also read with a running count, see read-zip-part.ts, so a zip that
src/lib/templates/oak-doc/parse-resolution-items.ts — The numbered resolutions typed in the Generate wizard. Each resolution starts with a line "## HEADING" followed by its text; any text above the first "##" line is the subject heading. A blank line in the text starts a new paragraph.
src/lib/templates/oak-doc/parse-word-xml.ts — Parses one Word XML part. Entities are kept raw so the part is written back exactly as it was read; the XML declaration is set aside because the parser would mangle it.
src/lib/templates/oak-doc/person-item.ts — One person of a contact, officer, signer or authorised representative list, as the item values under the list's name ("contact", "officer", "signer", "authorisedRepresentative"). Details Oakportal does not hold are blank.
src/lib/templates/oak-doc/prune-deleted-fields.ts — Clears fields that were deleted in the editor, as Oakcloud does before it fills a template: a field control that still shows Word's placeholder state, is empty, or holds only "Click here to enter text." is not a live field. Its text is dropped and the
src/lib/templates/oak-doc/read-condition-definitions.ts — The conditions a Word template defines, by id, read from its custom properties (docProps/custom.xml). A definition that is malformed is ignored rather than guessed.
src/lib/templates/oak-doc/read-docx-parts.ts — The names of the Word parts that hold text and fields: the main document, then headers and footers.
src/lib/templates/oak-doc/read-oak-doc-asked-tags.ts — Fields only a person can answer, one per generation: "custom.<key>" fields, and the fields of a chosen director, shareholder or contact or a resolution that Oakportal holds no record of. The Generate wizard asks for them like a plain template's own placeholders. Fields the
src/lib/templates/oak-doc/read-oak-doc-metadata.ts — The Word file record of an Oakcloud Word template (contentJson.oakDoc), or null when it does not carry a usable one.
src/lib/templates/oak-doc/read-title-options.ts — How a field prints, from its Word title: "Full address · UPPERCASE" or "Resolution date · dd/MM/yyyy". Everything after the first separator is an option: a case, or a date pattern.
src/lib/templates/oak-doc/read-zip-bytes.ts — The bytes of one part of a Word file; the inflated size is counted as it streams and the read stops at 20 MB
src/lib/templates/oak-doc/read-zip-part.ts — The text of one part of a Word file, or undefined when it has none (at most 20 MB)
src/lib/templates/oak-doc/refuse-embedded-pages.ts — Refuses a Word file with a web page or another file embedded in its text (altChunk), in any part
src/lib/templates/oak-doc/holds-embedded-page.ts — Whether one XML part of a Word file has another page embedded in its text, or names one
src/lib/templates/oak-doc/holds-embedded-page.test.ts — Tests holdsEmbeddedPage and decodeXmlPart in Chinese, Japanese and other encodings
src/lib/templates/oak-doc/word-check-speed.test.ts — The check of a Word file, on 20 MB parts made to be slow, with a time limit
src/lib/templates/oak-doc/reseed-copy.ts — Gives a copied paragraph and content control fresh ids so Word does not see duplicates. `nextId` hands out control ids, `nextHex` Word's paragraph ids.
src/lib/templates/oak-doc/resolution-paragraph.ts — One paragraph of the resolutions in the slot's paragraph formatting. A heading keeps with the next paragraph and has a tab stop at half an inch, and drops the slot's indent, so its text lines up after "1.<tab>".
src/lib/templates/oak-doc/resolution-paragraphs.ts — Custom resolution text as paragraphs of lines: a blank line starts a new paragraph, a single newline a line break.
src/lib/templates/oak-doc/resolution-prototype.ts — The formatting of the resolutions slot: the properties of its first paragraph and its first run.
src/lib/templates/oak-doc/resolution-run.ts — One run of the resolutions in the slot's run formatting, optionally bold (the bold goes after any style and font).
src/lib/templates/oak-doc/resolution-text-run.ts — A run holding some text.
src/lib/templates/oak-doc/resolve-conditions.ts — Resolves the condition blocks below the root: a block whose condition holds is replaced by its content, any other is removed. Returns the fields conditions test that have no value.
src/lib/templates/oak-doc/resolve-repeaters.ts — Repeats each repeating section (a block control tagged "repeat.directors" and so on) once per item, filling the item's fields and resolving the conditions that test them. A section with no items is removed. Sections whose tag has no entry in `items` are left
src/lib/templates/oak-doc/undecided-condition-error.ts — A document that can't be made because a condition asks for something Oakportal has no data for
src/lib/templates/oak-doc/resolve-scalar-fields.ts — Fills every field control below the root that has a value, and returns the tags that ended up without one: controls with no value are left as they were (the placeholder stays visible), and a value that is blank counts as missing too. Condition blocks, repeating
src/lib/templates/oak-doc/scan-oak-doc-file.ts — One read of a Word file for everything the app wants to know about its fields. Throws (plain English) when it is not a Word file, is too large to read safely, or has another page embedded in it.
src/lib/templates/oak-doc/sdt-property-val.ts — The w:val of one property of a content control ("tag", "alias", "id"), or "" when it has none.
src/lib/templates/oak-doc/serialise-word-xml.ts — Writes a parsed Word XML part back out, with its original declaration.
src/lib/templates/oak-doc/set-text-value.ts — Replaces the text of one w:t element. Leading or trailing spaces are kept with xml:space="preserve".
src/lib/templates/oak-doc/singapore-iso-date.ts — "2026-12-01" from a date, using the Singapore calendar day, or null for no date.
src/lib/templates/oak-doc/unsupported-label.ts — What a control tag needs that Oakportal cannot fill yet, in plain words, or null when it can be filled.
src/lib/templates/oak-doc/unwrap-sdt.ts — Replaces a content control by what is inside it. Returns the nodes that took its place.
src/lib/templates/oak-doc/word-element.ts — A new Word element with its children attached.
src/lib/templates/oak-doc/word-template-needs-text.ts — "Needs: reusable sections and per-person answers": what a Word template needs before it can be used, for lists and refusals.
src/lib/templates/oak-doc/write-control-value.ts — Writes a value into a field's content control, as Oakcloud does: the first text keeps its run formatting, line breaks become Word line breaks, other text in the control is cleared, and the value prints in the case and date pattern the field's title asks for.
src/lib/templates/oak-doc/xml-round-trip.test.ts — Tests for Word XML round trip, text helpers, formatPatternDate, field options in the title, evaluateCondition
src/lib/templates/officer-row.ts — One officer as a repeat-block item
src/lib/templates/partial-map.ts — Sections by reference name, keeping only those whose stored JSON is a tiptap document
src/lib/templates/placeholder-catalogue.test.ts — tests that every catalogue key and repeat field resolves from the one builder
src/lib/templates/placeholder-catalogue.ts — The placeholders a template author can insert. Keys match the data built by build-snapshot-data.ts
src/lib/templates/placeholder-token.ts — Template syntax. Field tokens are {{company.name}}; section references are {{> partial_key}};
src/lib/scroll/scroll-to-show.ts — How far a page scrolls so that a box can be read between the bars at its top and foot
src/lib/scroll/scroll-to-show.invariants.test.ts — Property tests of that way
src/lib/templates/render-cell.ts — A table cell or header cell with its spans
src/lib/templates/render-children.ts — The rendered children of a node, in order
src/lib/templates/render-node.ts — Renders one node of the tiptap document. Covers the StarterKit nodes, lists, tables and
src/lib/templates/render-table.ts — The body of a table, with its rows and cells; the wrapper is added by renderNode
src/lib/templates/render-template-body.test.ts — tests for render template body
src/lib/templates/render-template-body.ts — Renders the body of a template document as HTML. In preview mode the data fills the tokens and
src/lib/templates/render-template-html.test.ts — Tests for rendering a template page: editor JSON, stored-HTML fallback, Word notice and unsupported blocks
src/lib/templates/render-template-html.ts — The tiptap JSON stored on the template (DocumentTemplate.contentJson). Anything else renders empty
src/lib/templates/render-text-node.ts — Renders a text node: escaped, with its field tokens filled in (preview) and its marks applied
src/lib/templates/render-types.ts — Values for tokens. aliases hold the current item inside a repeat block
src/lib/templates/repeat-aliases.ts — The item names introduced by repeat blocks (the "officer" in {{#each officers as officer}})
src/lib/templates/safe-href.ts — Returns the escaped link target when it is http, https or mailto; otherwise null
src/lib/templates/sanitize-template-html.test.ts — tests for sanitize template html
src/lib/templates/sanitize-template-html.ts — Cleans letterhead and other HTML before it is stored or printed. Only a small set of tags,
src/lib/templates/shareholder-row.ts — One shareholder as a repeat-block item. Shares are counted with thousands separators
src/lib/templates/span-attr.ts — A colspan or rowspan attribute. Anything that is not a whole number from 2 to 99 is left out
src/lib/templates/template-data-types.ts — Placeholder data for a template: nested objects ("company" with "name"), the repeat lists ("officers"), and
src/lib/templates/template-field-refs.test.ts — tests for template field refs
src/lib/templates/template-field-refs.ts — The field keys a person fills in: tokens that are not repeat-item fields ("officer.name") and not sections
src/lib/templates/template-page-css.ts — Print styles for a template page. Page size and margins are set by the PDF renderer
src/lib/templates/page-styles.ts — All the styles of a printed page, for the PDF and for the sheets on the screen
src/lib/templates/sheets/sheet-box.ts — A printed page in pixels, rounded as Chrome does for a PDF
src/lib/templates/shows-date.ts — Whether a page shows a day, in any way a field prints one
src/lib/templates/shows-date.test.ts — Property test of that
src/lib/templates/sheets/sheet-zoom.ts — The size the pages of an editor get, never wider than their place
src/lib/templates/sheets/step-zoom.ts — One step larger or smaller, or none
src/lib/templates/sheets/is-sheet-zoom.ts — Whether a kept value is a size the pages can have
src/lib/templates/sheets/sheet-zoom.invariants.test.ts — Property tests of sizes and steps
src/lib/templates/sheets/printed-text-width.ts — How wide the text of a printed page is, in millimetres
src/lib/templates/sheets/band-room-mm.ts — How much of the page a letterhead band needs
src/lib/templates/sheets/place-property.ts — The style that carries a block's place in the editor, on the ruler's copy only
src/lib/templates/sheets/sheet-types.ts — Types of the sheets: a break, the printed copy, a room, a sheet
src/lib/templates/sheets/sum-sheets.ts — How high each room is and where the sheets stand
src/lib/templates/sheets/sum-sheets.invariants.test.ts — Property tests of those sums
src/lib/templates/template-partial-keys.ts — The section reference names used in a template document, without repeats
src/lib/templates/tiptap-types.ts — Minimal shape of tiptap (ProseMirror) JSON as stored in contentJson
src/lib/templates/walk-path.ts — Walks the remaining segments of a path through nested objects; undefined when a segment is missing
src/lib/templates/word-template-notes.ts — The label, hint and refusal text for Oakcloud Word templates
src/lib/templates/word-file-hint.ts — What a list says beside a template whose Word file is not ready
src/lib/templates/word-file-problem.ts — Why a Word template can't be used now, by the state of its file
src/lib/templates/word-template-option-label.ts — the text of one template in a pick list, without nested brackets
src/lib/templates/word-template-option-label.test.ts — Test: the template pick-list label
src/lib/templates/wrap-mark.ts — Wraps already-escaped inline HTML in the tag for one mark. Unknown marks are dropped
src/lib/templates/whole-tokens.ts — A text with every {{field}} in one piece again, without the web link an editor made of its name
src/lib/templates/field-link.ts — The link somebody gave a {{field}}, not an address made from its own letters
src/lib/templates/whole-tokens.invariants.test.ts — Property test: joining the pieces of a field changes no letter, and it prints its value
src/lib/templates/money-text-or-null.ts — MoneyTextOrNull (renamed from money-text.ts)
src/lib/uploads/accepted-upload-types.ts — accepted real MIME types
src/lib/uploads/detect-form-upload-type.test.ts — Tests for detectFormUploadType
src/lib/uploads/detect-form-upload-type.ts — The real type of a form upload, read from its bytes
src/lib/uploads/detect-upload-type.ts — MIME type from file content
src/lib/uploads/fold-mime-types.ts — Folds a stored list of allowed file types into the types Oakportal can check and the rest
src/lib/uploads/form-upload-types.test.ts — Tests for FORM_UPLOAD_TYPES
src/lib/uploads/form-upload-types.ts — The file types a form question can accept, with aliases, labels and extensions
src/lib/uploads/looks-like-csv.test.ts — Tests for looksLikeCsv
src/lib/uploads/looks-like-csv.ts — Safety check for a CSV upload (no signature): .csv name, valid UTF-8, no control characters
src/lib/uploads/max-upload-bytes.ts — 25 MB upload limit
src/lib/uploads/read-cfb-kind.test.ts — Tests for readCfbKind
src/lib/uploads/read-cfb-kind.ts — Tells an old Word file from an old Excel file by its directory (found by the header pointer); any other is neither
src/lib/uploads/read-upload-file.ts — reads and checks a form file
src/lib/uploads/upload-file.ts — checked upload type
src/lib/uploads/upload-type-allowed.test.ts — Tests for uploadTypeAllowed
src/lib/uploads/upload-type-allowed.ts — Whether a file's real type is one the question takes
src/lib/uploads/validate-upload-size.test.ts — tests for validate upload size
src/lib/uploads/validate-upload-size.ts — size check
src/lib/workspace/get-workspace-firm.ts — The firm details documents show: the workspace name, address and UEN
src/lib/workspace/write-workspace-firm.ts — Saves the firm address and UEN that documents show
src/lib/workspace/write-workspace-name.ts — raw Workspace rename with audit in one transaction
src/lib/audit-diff/diff-json.test.ts — Diff json tests
src/lib/audit-diff/diff-json.ts — The paths that were added, removed or changed between two audit snapshots, sorted by path
src/lib/audit-diff/display-leaf.ts — The text shown for one leaf: a secret value is always "[redacted]"
src/lib/audit-diff/flatten-json.ts — Flattens a JSON value into path -> leaf
src/lib/audit-diff/format-diff-value.ts — Shows one leaf value as short text
src/lib/audit-diff/is-plain-object.ts — True for a JSON object (not an array, not null)
src/lib/audit-diff/is-secret-key.ts — Keys whose values never appear in the audit drawer: passwords, tokens, secrets, encrypted copies and hashes
src/lib/audit-diff/types.ts — One changed path between two audit snapshots
src/lib/backup/backup-file-name.ts — File name for a downloaded backup, in UTC: oakportal-workspace-20261127T040000.tar.gz
src/lib/backup/backup-format.ts — Fixed names and types of a workspace backup file
src/lib/backup/backup-models.ts — Models that a backup leaves out (earlier backups and the ACRA mirror and its sync state)
src/lib/backup/backup-units.test.ts — Backup units tests
src/lib/backup/archive-writer.ts — Types of the streaming archive writer: add entries, finish, abort
src/lib/backup/assert-backup-fits.ts — Refuses a backup file above 2 GB, with what to do instead
src/lib/backup/backup-run-lock.ts — Name of the advisory lock a running backup holds
src/lib/backup/fail-interrupted-backups.ts — Marks backups whose server is gone as failed and removes their half files (raw read across workspaces)
src/lib/backup/gunzip-stream.ts — Unpacks gzip data as a stream; broken data reads as a damaged backup
src/lib/backup/open-archive-writer.ts — Streams a tar through gzip (and the lock) into a file, one entry at a time
src/lib/backup/open-archive-writer.test.ts — Property tests: what is written, plain or locked, reads back; a changed byte is refused
src/lib/backup/recover-after-crash.ts — At staff start: clears restore markers under the import lock, then closes cut-off backups
src/lib/backup/build-manifest.ts — The manifest for a backup: the format version, the schema migration it was taken at, the row count per model
src/lib/backup/data-entry-name.ts — The archive entry that holds one model's rows, one JSON object per line
src/lib/backup/encode-json-bytes.ts — A value as pretty JSON bytes (UTF-8)
src/lib/backup/encode-ndjson.ts — One JSON object per line, UTF-8
src/lib/backup/file-entry-name.ts — The archive entry that holds one stored file's bytes
src/lib/backup/first-names.ts — The first few file names for a sentence
src/lib/backup/left-out-count.ts — How many files a finished backup left out, from its manifest
src/lib/backup/format-bytes.ts — Sizes as the backup screen shows them: "512 B", "3.4 KB", "226 MB", "1.2 GB"
src/lib/backup/json-replacer.ts — JSON has no BigInt form, so a BigInt is written as its decimal text
src/lib/backup/manifest-schema.ts — What a backup file says about itself
src/lib/backup/read-backup-manifest.ts — Finds and reads the manifest among a backup's entries
src/lib/backup/schedule/backup-schedule-types.ts — Types for a backup schedule: daily or weekly, with a Singapore time of day
src/lib/backup/schedule/backup-schedule.test.ts — Tests for the schedule to cron conversion and the next run time
src/lib/backup/schedule/cron-to-schedule.ts — The reverse of scheduleToCron for the two patterns this screen writes; anything else is null
src/lib/backup/schedule/next-backup-run.ts — The first run time strictly after after, at the given Singapore wall-clock time
src/lib/backup/schedule/parse-time-of-day.ts — "HH:MM" in 24-hour time, or null when the text is not a time of day
src/lib/backup/schedule/schedule-to-cron.ts — Daily runs every day; weekly runs on Sundays
src/lib/backup/schedule/split-surplus-backups.ts — Which backups a schedule removes; the newest one with every file stays
src/lib/backup/schedule/split-surplus-backups.test.ts — Property test for it
src/lib/backup/tar/block-padding.ts — Zero bytes needed after a file's data to reach the next 512-byte block
src/lib/backup/tar/build-tar-header.ts — A ustar header block for one regular file
src/lib/backup/tar/concat-bytes.ts — Joins byte arrays end to end in one new array
src/lib/backup/tar/create-byte-reader.ts — Reads exact numbers of bytes from a stream of chunks
src/lib/backup/tar/read-tar-stream.ts — Reads the regular files of a ustar archive as a stream, in order
src/lib/backup/tar/parse-tar-octal.ts — Reads an octal tar field
src/lib/backup/tar/read-tar-name.ts — The entry name: text up to the first NUL in the 100-byte name field
src/lib/backup/tar/tar-archive.test.ts — Tar archive tests
src/lib/backup/tar/tar-checksum.ts — The header checksum: the sum of every header byte, with the checksum field itself counted as spaces
src/lib/backup/tar/tar-octal.ts — Octal text for a tar numeric field: zero-padded digits and a trailing NUL, exactly width bytes long
src/lib/backup/tar/tar-types.ts — One file inside a tar archive: its name in the archive, its bytes and its modification time (Unix seconds)
src/lib/backup/tar/write-ascii-field.ts — Copies ASCII text into a fixed-width header field
src/lib/mcp/find-catalogue-tool.ts — The catalogue entry for a tool name, or undefined for a name that is not a tool
src/lib/mcp/mcp-catalogue.test.ts — Mcp catalogue tests
src/lib/mcp/resolve-tool-states.ts — Each catalogue tool with its switch
src/lib/mcp/token/agent-token-format.ts — token prefix and length constants
src/lib/mcp/token/agent-token.test.ts — unit tests for token helpers
src/lib/mcp/token/build-agent-token.ts — makes a token, its prefix and hash
src/lib/mcp/token/expiry-from-days.ts — expiry moment from days
src/lib/mcp/token/hash-agent-token.ts — SHA-256 of a token
src/lib/mcp/token/token-status.ts — active, expired or revoked status
src/lib/mcp/tool-catalogue.ts — The tools Score gets through the MCP server, with their labels and groups (includes the onboarding tools)
src/lib/mcp/tool-types.ts — tool definition and state types

## prisma/schema

src/lib/score/assert-no-sensitive-text.ts — Refuses ID-number-shaped text and secrets in a Score body.
src/lib/score/read-ask-score-delivery.ts — Reads from a question's pageContext whether it is still being sent or failed to send
src/lib/score/ask-score-send-failed.ts — askScoreSendFailed(): whether a question never reached Score (marked failed, or "sending" for over a minute, counted from its latest send)
src/lib/score/ask-score-send-failed.test.ts — Test: failed, still sending, stale sending, a Retry of an old question, answered
src/lib/score/ask-score-row-not-sent.ts — askScoreRowNotSent(): the same check on a saved row, for Earlier questions, the downloads and the Home strip
src/lib/score/read-ask-score-send-state.ts — readAskScoreSendMarks(): the send marks (state, latest send time, failure reason) in a question's pageContext
src/lib/score/read-ask-score-page-context.ts — readAskScorePageContext(): the page a question was asked from, as saved in its row
src/lib/score/is-cloud-metadata-address.ts — Names the cloud IPv6 metadata address (fd00:ec2::254) that stays refused even for a listed origin
src/lib/score/is-score-tls-error.ts — Tells a certificate-not-trusted TLS failure from other network errors
src/lib/score/assert-score-host.ts — Allows loopback for Score, a private address for a listed SCORE_TRIGGER_ORIGINS https origin, otherwise applies the connector host rule.
src/lib/score/build-trigger-body.test.ts — Tests for the body builder and clipping.
src/lib/score/build-trigger-body.ts — Builds the raw JSON trigger body, with the fixed kind word, reference, title, link and clipped details.
src/lib/score/clip-text.ts — Trims and cuts text to a limit.
src/lib/score/decode-webhook-secret.test.ts — Tests for the secret decoder.
src/lib/score/decode-webhook-secret.ts — Decodes a whsec_ secret to its key bytes.
src/lib/score/is-retryable-score-failure.ts — Says whether a failed Score call may be retried.
src/lib/score/parse-json-object.ts — Parses JSON text to an object or null.
src/lib/score/parse-trigger-response.test.ts — Tests for each documented Score response.
src/lib/score/parse-trigger-response.ts — Reads Score's started, queued or failed answer.
src/lib/score/score-action-error.ts — Maps a thrown error to a Score action state.
src/lib/score/score-action-state.ts — The state type returned by Score server actions.
src/lib/score/score-failure-code.ts — Maps a failed response to Score's error code.
src/lib/score/score-failure-message.ts — The sentence shown for each Score failure code.
src/lib/score/ask-score-history.ts — Row and page types for the Earlier questions page and exports, with the page size (25) and export cap (5000)
src/lib/score/ask-score-history-status.ts — The plain status word (answered, sent, not sent, or what Score says) shared by the page and the CSV
src/lib/score/ask-score-turn.ts — One Ask Score question with its answer (the window's view type)
src/lib/score/score-job-view.ts — The job view type for the working strip.
src/lib/score/send-trigger.test.ts — Mocked-fetch tests for signing, refusals and timeouts.
src/lib/score/send-trigger.ts — The POST to a Score trigger: address and size checks, then signedScoreCall.
src/lib/score/sign-webhook.test.ts — Signature test against a computed vector.
src/lib/score/sign-webhook.ts — Standard Webhooks v1 signature over id, timestamp and body.
src/lib/score/trigger-kinds.ts — The seven Score trigger kinds, the six work kinds that share one trigger, and their labels.
src/lib/score/trigger-body-kinds.ts — The fixed "kind" word each trigger body carries, mapped from the trigger kind (never typed or an ID number).
src/lib/score/score-templates.ts — The two ready-made Score templates, the field mapping and the team advice, word for word as in docs/SCORE-SETUP.md.
src/lib/score/score-templates.test.ts — Tests that the templates match docs/SCORE-SETUP.md word for word, name only catalogue tools with their inputs, and keep the wording the agents rely on.
src/lib/auth/rate-limit/consume-rate-limit.ts — Takes one rate-limit slot atomically under an advisory lock per key
src/lib/score/assert-score-host.test.ts — Tests for the Score host rule (loopback literals, ports, vetted address)
src/lib/score/create-pinned-fetch.ts — POST that connects to the vetted IP (fixed lookup), adds Score's CA for listed origins and caps the answer
src/lib/score/build-score-tls-options.ts — TLS options for a Score call: SCORE_CA_FILE added to the roots only for a listed origin, verification on
src/lib/score/build-score-tls-options.test.ts — Tests that the extra CA applies only to listed origins
src/lib/score/is-listed-score-origin.ts — True when a URL is https and its exact origin is in SCORE_TRIGGER_ORIGINS
src/lib/score/load-score-ca.ts — Reads the SCORE_CA_FILE PEM once and caches it; errors name the path, never the content
src/lib/score/load-score-ca.test.ts — Tests for the cached CA read and its errors
src/lib/score/parse-score-origin.ts — Parses one SCORE_TRIGGER_ORIGINS entry to a normalised https origin or null
src/lib/score/score-ca-error.ts — Error for an unusable Score CA file (sendTrigger turns it into "blocked")
src/lib/score/score-trigger-origins.ts — Reads SCORE_TRIGGER_ORIGINS: the exact https origins Score may be called on over the LAN
src/lib/score/score-trigger-origins.test.ts — Tests for origin parsing and exact-origin matching
src/lib/score/create-pinned-fetch.test.ts — Tests for the pinned POST
src/lib/score/derive-question-id.ts — Ask Score question id from the workspace and webhook-id (a same-minute retry reuses the row and the recordId Score has)
src/lib/score/derive-question-id.test.ts — Tests for the derived question id
src/lib/score/derive-webhook-id.ts — webhook-id from kind, record, user and minute bucket (double clicks start one job)
src/lib/score/derive-webhook-id.test.ts — Tests for the derived webhook id
src/lib/score/is-score-local-target.ts — True for 127.0.0.1, ::1 or localhost on Score's allowed ports
src/lib/score/is-score-local-target.test.ts — Tests for the local Score target rule
src/lib/score/read-capped-text.ts — Reads a response body up to a byte cap
src/lib/score/read-capped-text.test.ts — Tests for the capped body read
src/lib/score/score-failure-code.test.ts — Tests that only known failure codes are kept

## src/lib/backup/lock
src/lib/backup/lock/backup-lock-record.ts — types for the stored lock
src/lib/backup/lock/backup-password-schema.ts — password policy (12 to 256 characters)
src/lib/backup/lock/build-lock-header.ts — writes the 57-byte header
src/lib/backup/lock/commit-backup-lock.ts — writes lock values and the audit entry in one transaction
src/lib/backup/lock/create-lock-material.ts — verifier, new lock salt and KEK for a password
src/lib/backup/lock/derive-file-key.ts — HKDF from the KEK and the file salt
src/lib/backup/lock/derive-key-encryption-key.ts — scrypt(password, lockSalt) to the KEK
src/lib/backup/lock/hash-backup-password.ts — Argon2id verifier (hash-wasm)
src/lib/backup/lock/is-locked-backup.ts — magic check on the first 8 bytes
src/lib/backup/lock/is-locked-mime-type.ts — true when a stored file is a locked backup
src/lib/backup/lock/lock-constants.ts — magic, versions, header layout, scrypt and Argon2 settings, mime type
src/lib/backup/lock/lock-errors.ts — BackupLockError
src/lib/backup/lock/lock-header-schema.ts — zod bounds for header fields; LockHeader type
src/lib/backup/lock/lock-round-trip.test.ts — round trip, wrong password, tamper, header bounds, verifier, KEK wrap
src/lib/backup/lock/create-lock-seal.ts — seals a stream with AES-256-GCM: header, then ciphertext, then the tag put in its place
src/lib/backup/lock/open-locked-stream.ts — opens a locked file as a stream; a wrong key or a change throws at the end
src/lib/backup/lock/read-lock-start.ts — reads the first bytes of a file, enough for the lock header
src/lib/backup/lock/parse-lock-header.ts — reads and checks the header before any key derivation
src/lib/backup/lock/read-backup-lock.ts — reads the lock from BackupSettings (raw client, sanctioned here)
src/lib/backup/lock/unwrap-key-encryption-key.ts — opens the sealed KEK for scheduled sealing
src/lib/backup/lock/verify-backup-password.ts — checks a typed password against the verifier
src/lib/backup/lock/wrap-key-encryption-key.ts — KEK sealed with encryptText
src/lib/backup/lock/scrypt-memory-bytes.ts — OpenSSL scrypt memory formula used for the header bound (new)
src/lib/backup/lock/write-audit-in-all-workspaces.ts — writes one lock audit row into every workspace in one statement (new)
src/lib/auth/rate-limit/reset-submit-key.ts — rate-limit key for password submissions from a reset link (per link or per address)
src/lib/auth/rate-limit/clear-sign-in-attempts.ts — Deletes one account's sign-in attempt rows (after a successful sign-in or a password reset)
src/lib/auth/rate-limit/release-rate-slot.ts — Gives a slot back
src/lib/auth/rate-limit/take-rate-slot.ts — Atomic slot take that returns the slot id
src/lib/auth/read-remember-choice.ts — reads whether the person ticked "Keep me signed in" (marker cookie)
src/lib/auth/remember-cookie-name.ts — name of the marker cookie that records "Keep me signed in"
src/lib/mail/queue-mail.ts — validates a mail and writes its QUEUED outbox row inside the caller's transaction
src/lib/mail/send-queued-mail.ts — delivers a queued mail after commit through the same transport choice and marks its outbox row SENT or FAILED with the transport used
src/lib/mail/send-via-smtp.test.ts — Checks the SMTP transport timeouts and attachments
src/lib/mail/mail-status.ts — Non-throwing read of MAIL_MODE for notices
src/lib/score/assert-no-sensitive-text.test.ts — tests that ID numbers in file-name forms and secrets are refused before Score
src/lib/score/ask-score-status-labels.ts — The words for an Ask Score question's state, shared by the page and the downloads
src/lib/score/http-address.ts — The address in a text when it is a readable http or https address
src/lib/score/score-link-url.test.ts — Tests for the Open Score link address
src/lib/score/score-link-url.ts — Where the Open Score link goes (SCORE_PUBLIC_URL, else the connection address unless it is loopback)
src/lib/jobs/jobs/task-stages-advance.ts — hourly job: completes due Wait until a date stages and answered form and document request stages
src/lib/workspace/is-workspace-role.ts — whether a role id belongs to the caller's workspace
src/lib/workspace/list-all-workspace-ids.ts — Ids of every workspace, suspended included, for jobs
src/lib/crypto/derive-subkey.test.ts — Tests subkey derivation
src/lib/crypto/derive-subkey.ts — Derives a purpose-specific 32-byte key from ENCRYPTION_KEY with HKDF and a label
src/lib/http/build-security-headers.test.ts — Tests the header builder, the secure rule and the build input check
src/lib/http/build-security-headers.ts — Builds the CSP (images from the app, data:, blob: and https), COOP, CORP, HSTS and other response headers from the environment for next.config.ts
src/lib/http/check-build-inputs.ts — Build-time log lines and errors for APP_SURFACE, COOKIE_SECURE and APP_URL
src/lib/http/ip-bucket.test.ts — Tests IPv4 and IPv6 bucketing
src/lib/http/ip-bucket.ts — The rate-limit bucket of an address (an IPv6 visitor is one /64)
src/lib/http/is-cross-site-embed.test.ts — Tests cross-site embed detection
src/lib/http/is-cross-site-embed.ts — True when an image is loaded by another site or opened as a page (Sec-Fetch headers)
src/lib/http/is-prefetch-request.test.ts — Tests prefetch detection
src/lib/http/is-prefetch-request.ts — True for a prefetch, prerender or Next router prefetch request
src/lib/http/secure-from-env.ts — One rule for "served over HTTPS" (COOKIE_SECURE, else an https APP_URL) shared by cookies and HSTS
src/lib/permissions/member-has-permission.ts — Whether an active member holds one permission through their role
src/lib/permissions/role-has-permission.ts — Whether a workspace role holds one permission
src/lib/permissions/assert-not-agent.test.ts — Test for the guard and its four wrappers
src/lib/permissions/assert-not-agent.ts — Shared person-only guard
src/lib/browser/copy-text.ts — Copies text with the Clipboard API, falling back to a textarea on plain HTTP
src/lib/browser/copy-text.test.ts — Tests for the clipboard and textarea fallback paths
src/lib/browser/copy-with-textarea.ts — The execCommand("copy") fallback using an off-screen textarea
src/lib/http/same-host-redirect.ts — Redirect built on a trusted base (allowed request host, else APP_URL origin)
src/lib/http/allowed-redirect-hosts.ts — The hosts a redirect may keep: the APP_URL host and a non-loopback bind address.
src/lib/http/redirect-env.ts — Env type the redirect base helpers read
src/lib/http/trusted-redirect-base.ts — The origin for a redirect: request host if allowed, else APP_URL
src/lib/http/same-host-redirect.test.ts — Tests for the same-host redirect
src/lib/crypto/id-number/id-number-shape.ts — The NRIC/FIN shape (S, T, F, G or M, seven digits, a letter; spaces, dashes and glued text allowed)
src/lib/crypto/id-number/has-id-number-text.ts — True when text holds an NRIC/FIN-shaped number
src/lib/crypto/id-number/mask-id-text.ts — Masks every NRIC/FIN-shaped number in text as S••••567A, through the same maskIdNumber rule as contacts (a drawn signature image is left as it is)
src/lib/crypto/id-number/mask-known-id-numbers.test.ts — Tests for mask-known-id-numbers
src/lib/crypto/id-number/mask-known-id-numbers.ts — Masks words matching the first character and last four of a number on record
src/lib/crypto/id-number/mask-id-json.ts — Deep copy of a JSON value with NRIC/FIN-shaped strings masked; stored JSON is never changed
src/lib/crypto/id-number/collect-id-number-strings.ts — The strings in a JSON value that hold an NRIC/FIN-shaped number, unmasked (for the audited reveal)
src/lib/crypto/id-number/has-id-number-json.ts — True when a JSON value holds an NRIC/FIN-shaped string
src/lib/crypto/id-number/mask-id-json.test.ts — Tests for masking text and JSON, idempotence and collecting ID strings
src/lib/http/is-loopback-bind.ts — True for a bind address only this machine can reach.
src/lib/crypto/id-number/is-id-number-key.test.ts — Tests for the key matcher
src/lib/crypto/id-number/is-id-number-key.ts — True when a JSON key names an ID number (whole-word match)
src/lib/crypto/id-number/mask-id-value.ts — Masks a whole value known to be an ID number, whatever its shape
src/lib/crypto/id-number/replace-id-numbers.ts — Masks NRIC/FIN numbers and labelled passports, reporting each original/mask pair
src/lib/crypto/id-number/check-nric-fin.test.ts — Added an M-series case
src/lib/crypto/id-number/check-nric-fin.ts — Source-cited check tables; M-series numbers accepted on shape only
src/lib/docx/band-blocks.ts — A letterhead band for the page header or footer of a Word file, kept where the workspace has it when the text has margins of its own
src/lib/docx/block-element.ts — Dispatches one block element (p, headings, lists, quote, pre, rule, table, container) and applies page breaks.
src/lib/docx/block-nodes.ts — Turns sibling nodes into Word blocks, gathering loose inline content into paragraphs.
src/lib/docx/build-docx.test.ts — Unit test: unzips the DOCX and checks the XML.
src/lib/docx/build-docx.ts — Builds the Word file from document HTML, page size, margins and letterhead bands.
src/lib/docx/cell-starts.ts — The column each cell of a table starts in, row by row
src/lib/docx/docx-styles.ts — Word default and heading styles matching the PDF.
src/lib/docx/heading-block.ts — H1–h4 as Word headings.
src/lib/docx/html-blocks.ts — Word blocks for a piece of HTML (used for header and footer bands).
src/lib/docx/image-run.ts — Embeds data-URI PNG, JPEG or GIF pictures, scaled to fit.
src/lib/docx/image-size.ts — Reads picture size from PNG, JPEG or GIF headers.
src/lib/docx/inline-runs.ts — Text runs for inline content (bold, italic, underline, strike, links, breaks, images).
src/lib/docx/is-whole-row.ts — Whether a table row stays whole on one page, as one of its cells says
src/lib/docx/list-blocks.ts — Bullet and numbered lists with nesting and per-list numbering.
src/lib/docx/keep-for.ts — How one of several blocks is kept on a page with the rest
src/lib/docx/keeps-together.ts — Whether a block must stay on one page
src/lib/docx/number-run.ts — A clause number as text and a tab
src/lib/docx/word-and-pdf-match.test.ts — Real Chrome and LibreOffice: same words, order and page breaks; bundled font; signature block kept whole
src/lib/docx/new-block-context.ts — Makes a fresh block context for the body, header or footer.
src/lib/docx/numbering-config.ts — Bullet and numbered list definitions.
src/lib/docx/page-break-mode.ts — Detects a page-break style or class on an element.
src/lib/docx/page-setup.ts — Word page size, margins and text width.
src/lib/docx/paragraph-block.ts — One Word paragraph with alignment, list marker, indent and page break.
src/lib/docx/pre-block.ts — Preformatted text block.
src/lib/docx/read-style.ts — Reads text-align, colour, font-size, left margin and hanging first line from an inline style.
src/lib/docx/rows-of.ts — Finds a table's rows across thead, tbody and tfoot.
src/lib/docx/rule-block.ts — Horizontal rule paragraph.
src/lib/docx/span-of.ts — Reads colspan and rowspan values.
src/lib/docx/table-block.ts — Tables with borders, column widths, spans and bold header cells.
src/lib/docx/take-page-break.ts — Hands a pending page break to the next block once.
src/lib/docx/text-of.ts — Plain text of an element.
src/lib/docx/types.ts — Shared types for the HTML-to-Word builder (run style, block context, list registry).
src/lib/docx/letter-print.test.ts — Tests with the real Chrome and LibreOffice that the PDF and the Word file have the same fonts and number of pages
src/lib/docx/look-columns.ts — How wide each column of a table is, in twips, from the cells that have a width of their own
src/lib/docx/look-paragraph.ts — The spacing, indents and lines of a paragraph of its own, as Word stores them; what the look leaves out, Word takes from the page's style
src/lib/docx/row-height.ts — The least height of a table row, from the cells that have one of their own; undefined lets the text decide
src/lib/docx/word-line.ts — A drawn line as Word stores it, its width in eighths of a point
src/lib/backup/restore/apply-cycle-fixups.ts — Writes the circular links back after all inserts.
src/lib/backup/restore/apply-redacted-values.ts — Keeps a live copy when its hash matches, otherwise leaves it empty.
src/lib/backup/restore/apply-redacted-values.test.ts — Tests which blanked values a restore keeps or counts as lost
src/lib/backup/restore/build-restore-report.ts — Builds the report and notices.
src/lib/backup/restore/capture-redacted-values.ts — Reads live link copies and message bodies before deletion.
src/lib/backup/restore/detach-cycle-columns.ts — Nulls circular links before insert and keeps the real values.
src/lib/backup/restore/ensure-restorer-membership.ts — Keeps the restoring person's membership.
src/lib/backup/restore/execute-restore.ts — Orchestrates staging, transaction, file removal and rollback cleanup.
src/lib/backup/restore/insert-model-rows.ts — Batched insert through `jsonb_populate_recordset`.
src/lib/backup/restore/parse-ndjson-rows.ts — NDJSON stream to row objects.
src/lib/backup/restore/check-restore-archive.ts — Refuses a backup whose workspace, counts or files do not match its manifest.
src/lib/backup/restore/place-restore-files.ts — Second pass: streams the files missing on disk into storage before the transaction.
src/lib/backup/restore/plan-restore-files.ts — Which packed files go where, and which are already on disk.
src/lib/backup/restore/read-archive-contents.ts — First pass over a backup: rows in memory, files only hashed.
src/lib/backup/restore/read-json-body.ts — JSON from a streamed entry, or null.
src/lib/backup/restore/plan-restore-steps.ts — Reuses the purge plan, filtered to the replaced models, plus insert order, cycle columns and user references.
src/lib/backup/restore/redacted-hash-columns.ts — Lookup-hash column paired with each redacted link copy.
src/lib/backup/restore/remove-stored-files.ts — Removes stored files by key.
src/lib/backup/restore/replace-damaged-files.ts — After the database change: swaps the backup's files in for damaged ones, and says which.
src/lib/backup/restore/undo-placed-files.ts — Takes away what a failed restore wrote.
src/lib/backup/restore/resolve-missing-users.ts — Handles backup rows that name deleted accounts.
src/lib/backup/restore/restore-model-sets.ts — Which models are replaced and which are kept (Role, AuditLog).
src/lib/backup/restore/restore-types.ts — Types for the archive, plan, report and run.
src/lib/backup/restore/run-restore-transaction.ts — The single transaction: clear, insert, fix links, audit.
src/lib/backup/restore/clear-restore-marker.ts — Clears the marker
src/lib/backup/restore/clear-stale-restore-markers.ts — Clears markers left by crashed restores
src/lib/backup/restore/credentials/capture-live-credentials.ts — Reads live link and secret state
src/lib/backup/restore/credentials/carry-client-request.ts — Request link carry or void
src/lib/backup/restore/credentials/carry-connector.ts — Connector key carry; vanished connectors disabled
src/lib/backup/restore/credentials/carry-contact-form-link.ts — Personal form link carry or void
src/lib/backup/restore/credentials/carry-form-draft.ts — Form resume link carry or void
src/lib/backup/restore/credentials/carry-live-credentials.ts — Applies each model's carry step
src/lib/backup/restore/credentials/carry-score-trigger.ts — Score trigger carry; vanished ones off
src/lib/backup/restore/credentials/carry-signing-recipient.ts — Signing link and access code carry or void
src/lib/backup/restore/credentials/credential-columns.ts — Live columns read per model
src/lib/backup/restore/credentials/credential-notices.ts — Restore notices for credentials
src/lib/backup/restore/credentials/credential-types.ts — Shared types for credential carrying
src/lib/backup/restore/credentials/earlier-iso.ts — The earlier of two dates, null meaning never
src/lib/backup/restore/credentials/iso-of.ts — Date to ISO text
src/lib/backup/restore/credentials/prepare-kept-credential-rows.ts — Added-back tokens revoked, tool switches off, Score disconnected
src/lib/backup/restore/credentials/set-column.ts — Sets a row column and reports a change
src/lib/backup/restore/parse-ndjson-rows.test.ts — Tests for NDJSON and tar views
src/lib/backup/restore/record-limit-warning.ts — Warning on a backup with more records than a restore opens
src/lib/backup/restore/restore-max-bytes.ts — RESTORE_MAX_BYTES: how much record text a restore may read into memory (default 256 MB)
src/lib/backup/restore/restore-too-large-message.ts — The refusal text for oversize backups
src/lib/backup/restore/set-restore-marker.ts — Sets the marker
src/lib/db/assert-workspace-writable.ts — Refuses writes while a restore runs
src/lib/db/is-restore-writer.ts — True inside a restore's own work for that workspace
src/lib/db/restore-marker-constants.ts — Marker max age and the refusal message
src/lib/db/restore-writer-store.ts — AsyncLocalStorage naming the restore that may write
src/lib/db/run-as-restore-writer.ts — Runs the restore's own work as the allowed writer
src/lib/db/escape-like.test.ts — Tests for `escapeLike`.
src/lib/db/escape-like.ts — Escapes `%`, `_` and `\\` for LIKE/ILIKE patterns.
src/lib/db/pool-max.ts — Reads OAKPORTAL_DB_POOL_MAX (1 to 200, default 10) for the pg pool size
src/lib/db/scoped-tx-store.ts — Async-local store holding the transaction client of the current scoped $transaction
src/lib/db/assert-plain-json.ts — Throws unless a value is plain JSON data
src/lib/db/to-input-json-object.ts — Checks a value is a plain JSON object and returns it as Prisma Json input
src/lib/db/to-input-json.test.ts — Tests for the Prisma Json input helpers
src/lib/db/to-input-json.ts — Checks a value is plain JSON and returns it as Prisma Json input
src/lib/http/client-ip.test.ts — Tests for `clientIp`.
src/lib/validation/format-issue-message.ts — Message for a format issue (email, url, date, id).
src/lib/validation/install-zod-messages.ts — Registers the global zod `customError`; imported for its side effect.
src/lib/validation/is-date-key.ts — True when the key names a date.
src/lib/validation/is-picked-key.ts — True when the key ends in Id or Ids.
src/lib/validation/issue-subject.test.ts — Checks field keys read as plain words ("sentAt" is "time", "expiresAt" is "expiry time")
src/lib/validation/issue-subject.ts — Plain-words field name from the issue path, with natural wording for sent, expires and closes keys.
src/lib/validation/last-path-name.ts — Last named step of an issue path.
src/lib/validation/plain-issue-message.test.ts — Tests the plain zod messages.
src/lib/validation/plain-issue-message.ts — Turns one zod issue into a plain sentence.
src/lib/validation/required-message.ts — "Enter a name." / "Enter a date." / "Choose a company." for an empty field.
src/lib/validation/summarise-field-errors.ts — One summary line from the field errors.
src/lib/validation/valid-subject-message.ts — "Enter a valid <field>." fallback.
src/lib/validation/with-article.ts — "a" or "an" before a field name.
src/lib/validation/parse-or-throw.test.ts — Tests for parseOrThrow, summariseFieldErrors and ValidationError
src/lib/backup/restore/build-row-upgrade.ts — Per-model columns to insert, refusals and notices
src/lib/backup/restore/prepare-row-upgrade.ts — Works out the row upgrade for an older backup from the live tables
src/lib/backup/restore/read-table-columns.ts — Live columns (nullable, default) from `information_schema`
src/lib/backup/restore/pick-insert-columns.ts — Works out the insert columns from the rows at insert time
src/lib/backup/restore/replay-migration-row-fixes.ts — Makes a migration's row changes on the rows of an older backup
src/lib/backup/restore/replay-migration-row-fixes.test.ts — Test of the e-signing expiry reminder row change
src/lib/backup/restore/safe-migrations.ts — Allowlist of additive migrations a restore may cross, plus `firstUnsafeMigration`
src/lib/backup/restore/safe-migrations.test.ts — Test that the migration is listed; every migration on disk after the oldest restorable one must be listed
src/lib/http/content-disposition.test.ts — Tests for that helper.
src/lib/http/content-disposition.ts — Shared Content-Disposition builder (ASCII fallback plus RFC 5987 UTF-8 name).
src/lib/http/extra-origins.test.ts — Tests for APP_EXTRA_ORIGINS parsing and redirects keeping a listed host
src/lib/http/extra-origins.ts — Reads APP_EXTRA_ORIGINS: further addresses (host and scheme) a redirect may keep
src/lib/jobs/jobs/forms-cleanup.test.ts — New mocked test for M1.
src/lib/jobs/jobs/forms-cleanup-workspace.ts — Forms cleanup of one workspace (drafts, orphan uploads, files)
src/lib/jobs/scheduler-status.ts — Reports whether SCHEDULER_ENABLED is on
src/lib/jobs/cron-interval-ms.ts — Turns a simple cron expression into its interval in milliseconds
src/lib/jobs/job-label.ts — Plain-English names for the core jobs
src/lib/jobs/judge-job-status.test.ts — Tests for the cron interval and job status judge
src/lib/jobs/judge-job-status.ts — Decides whether a job is ok, finished with problems, late, failed or waiting
src/lib/jobs/job-result.ts — How a job that carries on past failures ends: fails, finishes with problems, or succeeds
src/lib/jobs/job-result.test.ts — Tests jobResult and every workspace-loop job with all or one workspace failing
src/lib/jobs/workspace-job-result.ts — jobResult that names how many workspaces failed
src/lib/jobs/list-job-status.ts — Lists registered jobs with their last JobRun and health
src/lib/pdf/limit-soffice-runs.test.ts — Tests for limitSofficeRuns
src/lib/pdf/limit-soffice-runs.ts — Runs one LibreOffice job when a place is free: at most two at once, the rest wait their turn in order. A job that fails still frees its place.
src/lib/pdf/report-chrome-missing.test.ts — Test for the one-time error.
src/lib/pdf/report-chrome-missing.ts — Logs the "Set OAK_CHROME" error once when the Chrome binary is missing.
src/lib/pdf/run-soffice.ts — Runs LibreOffice (or a stand-in) as the leader of its own process group, so a run that hangs can be stopped with everything it started. Resolves "missing" when the command does not exist, "timeout" after the time limit (the whole group is killed), else LibreOffice gets only the environment values it needs.
src/lib/pdf/safe-word-copy.test.ts — Tests for safeWordCopy, with the real LibreOffice too: an embedded page is refused, and a file with pictures, chart, footnote and embedded font prints the same
src/lib/pdf/safe-word-copy.ts — The copy of a Word file LibreOffice gets: refused with a page embedded in it, packed again, with only the relationships isSafeRelationship lets through
src/lib/pdf/set-long-words.ts — Runs break-long-words on a printable page, on lines of the width it prints with
src/lib/error-to-form.test.ts — Tests the shared mapper and that the wrappers log once without leaking values
src/lib/error-to-form.ts — The one shared mapper from a thrown value to form error text (known errors as-is, unexpected ones logged with a reference id)
src/lib/pdf-fonts/collect-strings.ts — Collects every string in a value to decide which fonts to embed
src/lib/pdf-fonts/create-font-set.ts — Per-document font set: Helvetica plus lazily embedded Noto fonts; measure and draw lay lines out both ways and shape Arabic, Devanagari and Tamil
src/lib/pdf-fonts/font-files.ts — Locates and caches the Noto font files in assets/fonts (Latin, Arabic, Devanagari, Tamil, Chinese and Japanese)
src/lib/pdf-fonts/read-font-file.ts — Reads and caches a font file from assets/fonts
src/lib/pdf-fonts/index.ts — Public exports of the PDF font module
src/lib/pdf-fonts/noto-covers.ts — Checks whether a Noto font has a glyph for a code point (the Devanagari font for its own script only)
src/lib/pdf-fonts/pdf-fonts.test.ts — Tests for Chinese, curly quotes and Tamil stamping, the "?" fallback, and the certificate
src/lib/pdf-fonts/regenerator-shim.ts — Minimal regeneratorRuntime so fontkit's Tamil shaper runs
src/lib/pdf-fonts/split-runs.ts — Splits text into runs by font and records characters no font covers
src/lib/pdf-fonts/types.ts — Shared types of the font set: fonts of a run, draw options and the report of unprintable characters
src/lib/pdf-fonts/font-dir-candidates.ts — Font folder search order (`OAK_FONTS_DIR`, `cwd`, module-relative)
src/lib/pdf-fonts/pad-subset-glyphs.ts — Installs the odd-length glyph padding once per process
src/lib/pdf-fonts/patch-subset-prototype.ts — Idempotent `_addGlyph` wrapper that pads glyph records
src/lib/pdf-fonts/pdf-fonts-subset.test.ts — Tests for glyph integrity of the embedded subsets and for missing-font fallback
src/lib/pdf-fonts/pdf-fonts-bold.test.ts — Tests for faux bold in Noto runs and Helvetica-Bold for Latin-1
src/lib/pdf-fonts/bundled-fonts.ts — The document fonts whose four files are all on this server
src/lib/pdf-fonts/bundled-fonts.test.ts — Tests that only complete fonts are offered, and that only their files are served, to staff
src/lib/pdf-fonts/font-face-css.ts — The four faces of a document font as CSS with the files inside; missing files give way to the next bundled font, and the log says so
src/lib/pdf-fonts/font-face-css.test.ts — Tests that every font file and licence is there, goes into the page, and what stands in for a missing one
src/lib/pdf-fonts/font-faces.ts — The four looks of a document font (regular, bold, italic, bold italic), each with its file name
src/lib/pdf-fonts/next-font.ts — The font words print in: their own when its files are there, else the one nearest in look
src/lib/pdf-fonts/bidi-class.ts — Bidi class of one character for the line layout (the UAX #9 table, simplified)
src/lib/pdf-fonts/draw-shaped-run.ts — Draws shaped glyphs at their fontkit positions, with TJ numbers and text rises
src/lib/pdf-fonts/layout-runs.test.ts — Tests run order and mirroring in mixed Arabic, Devanagari and Latin lines
src/lib/pdf-fonts/layout-runs.ts — Font runs of a line in visual order: right-to-left runs reversed, Helvetica runs mirrored
src/lib/pdf-fonts/layout-fallback.test.ts — Tests that a line that cannot be laid out is still drawn
src/lib/pdf-fonts/shape-fallback.test.ts — Tests that a run that cannot be shaped is still drawn
src/lib/pdf-fonts/shape-run.ts — Shapes one run with fontkit (joining, marks, reordering), values in 1/1000 em, no PDF change
src/lib/pdf-fonts/shaped-runs.test.ts — Tests shaped Arabic, Devanagari and Tamil: outlines, positions, width, rotation, stamping, ActualText and pdf.js extraction
src/lib/pdf-fonts/unprintable-characters.test.ts — Tests which characters no bundled font can print
src/lib/pdf-fonts/unprintable-characters.ts — Characters of a text that no bundled font can print (for send warnings, server only)
src/lib/pdf-fonts/visual-segments.test.ts — Tests visual spans: Latin, Arabic, numbers, brackets, isolates and a mixed-input property check
src/lib/pdf-fonts/visual-segments.ts — Simplified UAX #9 for one line: logical text to visual spans with bidi levels
src/lib/pdf-fonts/write-samples.test.ts — Writes the sample PDFs for review (only with SAMPLES_DIR set to a folder)

## src/lib/qr
src/lib/qr/add-qr-error-correction.ts — Splits the data into blocks and adds their error-correction bytes, for the certificate's QR code
src/lib/qr/append-bits.ts — Appends a value to a bit list, for the certificate's QR code
src/lib/qr/encode-qr-data.ts — Encodes a text of up to 106 bytes as data codewords, for the certificate's QR code
src/lib/qr/generate-qr-matrix.ts — Builds the module matrix, for the certificate's QR code
src/lib/qr/generate-qr-matrix.test.ts — Tests the QR matrix
src/lib/qr/qr-constants.ts — Version, sizes and the matrix type, for the certificate's QR code
src/lib/qr/reed-solomon-divisor.ts — The Reed-Solomon divisor polynomial, for the certificate's QR code
src/lib/qr/reed-solomon-multiply.ts — Multiplication in the Reed-Solomon field, for the certificate's QR code
src/lib/qr/reed-solomon-remainder.ts — The Reed-Solomon remainder of a data block, for the certificate's QR code
src/lib/ui/flash-cookie.test.ts — Tests the contact flash wording ("Contact added", "Contact saved")
src/lib/ui/flash-cookie.ts — Name and lifetime of the flash cookie that carries a saved message across a redirect
src/lib/ui/read-css-token.ts — Reads a CSS token for canvas drawing
src/lib/ui/read-flash-text.test.ts — Tests for readFlashText
src/lib/ui/read-flash-text.ts — Reads the waiting flash message from a cookie string
src/lib/ui/set-flash-message.test.ts — Tests for setFlashMessage
src/lib/ui/set-flash-message.ts — Leaves a short flash message for the next page to show as a toast (never fails the save)
src/lib/audit/agent-act-summary.test.ts — tests the "Via Score" and "By agent" audit prefix
src/lib/audit/agent-act-summary.ts — prefixes an audit summary when an agent acted directly ("Via Score: " or "By agent <name>: ")
src/lib/mcp/act-tool-names.test.ts — Tests that every act tool is listed as reaching a client or not
src/lib/mcp/act-tool-names.ts — the closed list of agent tools that act directly with no approval (8, with generate_document and prepare_envelope), and the five of them that reach a client and three that do not
src/lib/permissions/agent-act-passes.test.ts — tests that an agent act ctx passes only the guard named for its own tool
src/lib/permissions/agent-act-passes.ts — true only for the agent ctx runMcpTool builds for one named act tool
src/lib/permissions/assert-person-or-agent-act.ts — person-only guard with one narrow pass for the named act tool
src/lib/validation/date-range-message.test.ts — Test for the reversed date range message
src/lib/validation/date-range-message.ts — The message for a date range whose To is before its From, or null when the range is fine
src/lib/validation/far-future-date-message.test.ts — Test for the far-future date warning
src/lib/validation/far-future-date-message.ts — A warning for a date more than five years from today, or null
src/lib/validation/reveal-reason-schema.ts — Zod schema for the reason given when revealing an ID number (5 to 200 characters, trimmed)
src/lib/validation/reveal-reason-schema.test.ts — Tests for revealReasonSchema
src/lib/validation/looks-like-email.ts — whether an address typed in a form has the shape the server accepts
src/lib/validation/looks-like-email.test.ts — tests for looksLikeEmail
src/lib/validation/future-date-message.test.ts — Checks the warning for a day after today (and none for today, the past or blank)
src/lib/validation/future-date-message.ts — Warns when a date that belongs in the past (date of incorporation) is after today in Singapore

## template files in backups
src/lib/backup/template-file-entry-name.ts — Archive entry name for one template file.

## template files follow-ups
src/lib/storage/local-disk-provider-put-new.test.ts — putNew creates once and cleans up a failed write.
src/lib/backup/restore/older-manifest-template-files.test.ts — A backup without template file lists still reads and restores.
src/lib/backup/restore/older-backup-with-acra-models.test.ts — An older backup that lists the ACRA models still opens, skips them, and a restore never replaces the mirror
src/lib/sort/compare-values.test.ts — Tests the sort comparison
src/lib/sort/compare-values.ts — Compares two values for sorting: numbers and dates by value, text without regard to capitals
src/lib/sort/paginate-rows.test.ts — Tests cutting a page from a sorted list
src/lib/sort/paginate-rows.ts — One page of an already sorted array
src/lib/sort/clamp-page.ts — The page to read for a list with a known total; a page past the end reads the last page
src/lib/sort/clamp-page.test.ts — Tests for clampPage
src/lib/sort/with-sort-params.ts — Adds the column order to a list link so pagers keep it
src/lib/sort/with-sort-params.test.ts — Tests for withSortParams
src/lib/sort/read-sort.test.ts — Tests reading the sort from the address
src/lib/sort/read-sort.ts — Reads ?sort= and ?dir= for the allowed columns of a list
src/lib/sort/sort-rows.test.ts — Tests sorting rows
src/lib/sort/sort-rows.ts — Sorts rows by a column, case-insensitive, empty values last, stable
src/lib/sort/sort-types.ts — The sort state type (key and direction)
src/lib/sort/prune-selection.test.ts — Tests pruning the selection
src/lib/sort/prune-selection.ts — Keeps only the ticked ids that are still on screen
src/lib/sort/read-clamped-page.test.ts — Property test: a list with rows never shows an empty page
src/lib/sort/read-clamped-page.ts — Reads a database-cut list again as its last page when the page asked for is past the end

## word template extras (per-person answers, agreement slots)
src/lib/templates/oak-doc/agreement-prototype-tags.ts — The tags of the layout pieces a Word letter's fee and company slots may hold. The renderer copies them for each company, service and charge and fills them; they never survive in the finished document.
src/lib/templates/oak-doc/agreement-slots.test.ts — Tests for an engagement letter's services, fees and companies.
src/lib/templates/oak-doc/apply-person-answers.ts — Adds each person's answers to their item as the "item.<key>" values the section prints. Every question the section asks is set, blank when it has no answer, so a condition on it is false rather than unknown.
src/lib/templates/oak-doc/build-default-fee-table.ts — The standard fee table, for a letter whose fee slot holds no layout of its own: a Description and Fee header, then each company's name (underlined) with its fees under it, a blank row between companies.
src/lib/templates/oak-doc/fill-agreement-slots.ts — Fills the three slots of an engagement letter in one part: the services (each scope of work in the slot's formatting), the fee table (the template's own layout, or the standard table) and the list of companies.
src/lib/templates/oak-doc/fill-person-answers.ts — The sections' items with each person's answers to the template's per-person questions added, and what is wrong with the answers. People are matched by the key their name gives them in the section's list.
src/lib/templates/oak-doc/fill-prototype-field.ts — Writes a value into every field control of a copied layout block that has this tag, and unwraps the control so only the text stays.
src/lib/templates/oak-doc/fill-sow-row.ts — Fills one service's row of a fee layout.
src/lib/templates/oak-doc/find-controls-tagged.ts — The content controls below the root whose tag is one of the given tags, in document order.
src/lib/templates/oak-doc/find-person-field-slots.ts — Every per-person field ("item.<key>") control below the root, with the repeating section it sits in. A control outside any section has no people to answer for and is left out.
src/lib/templates/oak-doc/format-person-answer.ts — What an answer prints: a number grouped ("12,500"), an amount as money ("S$1,234.00"), a date as "1 Dec 2026" (with the calendar date behind it, for the field's own date pattern).
src/lib/templates/oak-doc/html-align.ts — The alignment an element's style asks for ("text-align: justify" is Word's "both"), or undefined.
src/lib/templates/oak-doc/html-block-nodes.ts — The Word paragraphs and tables of agreement wording (the HTML a scope of work is written in): paragraphs, headings (bold, kept with the next paragraph), bullet and numbered lists (a marker and a hanging indent, nested lists indent
src/lib/templates/oak-doc/html-inline-runs.ts — The runs of one line of agreement wording: text (spaces collapsed as a browser would), line breaks, and the bold, italic, underline and strike-through the markup asks for.
src/lib/templates/oak-doc/html-line-runs.ts — The runs of a line, with the spaces a browser would not show at its start and end dropped. Empty for a line of nothing but spaces.
src/lib/templates/oak-doc/html-paragraph.ts — One paragraph of agreement wording in the slot's paragraph formatting (its font, spacing and alignment), with the indent, alignment and page break the wording asks for.
src/lib/templates/oak-doc/html-run.ts — One run of agreement wording: some text (or a line break) in the slot's run formatting, with the marks the wording asks for.
src/lib/templates/oak-doc/html-table-node.ts — An HTML table in agreement wording as a Word table: single borders, columns of equal width, each cell holding its own paragraphs.
src/lib/templates/oak-doc/html-table-rows.ts — The rows of an HTML table, whether they sit directly in it or in its head, body or foot.
src/lib/templates/oak-doc/html-to-word-blocks.ts — The wording of a scope of work (HTML) as Word paragraphs and tables, set in the formatting of the slot it goes into.
src/lib/templates/oak-doc/insert-before-node.ts — Puts a node in the same parent, just before another node.
src/lib/templates/oak-doc/is-agreement-tag.ts — True for a control that belongs to an engagement letter: the services, fees and companies slots (and the pieces of the layouts inside them), the per-service controls, and the repeating list of the agreement's companies with its fi
src/lib/templates/oak-doc/is-html-block-tag.ts — True for an element that is a block of its own, not part of a line of text.
src/lib/templates/oak-doc/normalise-label.ts — A label compared as people read it: same letters whatever the spacing, width forms or case.
src/lib/templates/oak-doc/oak-doc-agreement-types.ts — A company the agreement covers.
src/lib/templates/oak-doc/paragraph-holding.ts — The paragraph a field control sits in (the first control with this tag below the root), if any.
src/lib/templates/oak-doc/paragraph-id-source.ts — Fresh ids for copied content: control ids above any in the part, and Word paragraph ids not yet used in it.
src/lib/templates/oak-doc/paragraph-property-order.ts — The order Word expects the properties of a paragraph in (a property out of this order can make Word refuse the file).
src/lib/templates/oak-doc/parse-person-amount.ts — A typed amount ("0.05", "S$1,000.50", "1 000") as a number; null when it is not one.
src/lib/templates/oak-doc/person-answers.test.ts — Tests for the questions a template asks about each person.
src/lib/templates/oak-doc/person-field-label.ts — "certificate_no" to "Certificate no": a question's label when the template does not name it.
src/lib/templates/oak-doc/person-field-types.ts — A per-person question a Word template asks (an "item.<key>" field inside a repeating section of people): the shares each person transfers, a certificate number.
src/lib/templates/oak-doc/person-fields-by-section.ts — The questions of each section of people: the controls found in the file, named and typed by the template's own definitions where it has them (otherwise a plain text answer labelled from the key). In the order the file uses them.
src/lib/templates/oak-doc/person-keys.ts — A stable key for each person in a list: their name in lower case, with "#2", "#3" for a repeated name. The questions and the document build the list the same way, so the key finds the same person.
src/lib/templates/oak-doc/person-section-label.ts — A section of people in plain words: "repeat.directors" is "Directors", "repeat.contacts.corporate-secretary-to-be-appointed" is "Corporate secretary to be appointed", "repeat.officers.secretary" is "Secretary".
src/lib/templates/oak-doc/read-person-field-definitions.ts — The per-person questions a template's stored field list defines (Oakcloud's "personField" entries): label, kind of answer, whether it is required and what it must add up to. Keyed "<section tag>|<key>". A damaged entry is ignored.
src/lib/templates/oak-doc/read-relationships.ts — The relationships in one .rels part of a Word file, however they are written
src/lib/templates/oak-doc/render-entity-appendix.ts — The companies list of an engagement letter. A slot that holds a line with the name and UEN fields is repeated for each company, keeping its own numbering and formatting; an empty slot gets "1. Name (UEN: x)" lines.
src/lib/templates/oak-doc/render-fee-prototype.ts — A fee layout the template owns: the fee slot holds one company group with one service row inside (and optionally a charge row inside that).
src/lib/templates/oak-doc/render-service-sections.ts — The services of an engagement letter as Word paragraphs, set in the slot's own formatting (the slot's first paragraph and run are the model).
src/lib/templates/oak-doc/replace-slot-control.ts — Replaces a block control (an agreement slot) by the given nodes.
src/lib/templates/oak-doc/resolve-person-answers.ts — The answers to the per-person questions as they will print, and what is wrong with them: a required (or totalled) answer missing, a number that is not one, or numbers that do not add up to the shared value they must total.
src/lib/templates/oak-doc/set-paragraph-property.ts — Sets one property of a paragraph's properties (w:pPr) in the place Word expects it, replacing the same property if it is there.
src/lib/templates/oak-doc/word-table-cell.ts — One table cell of the standard fee table: some text (bold or underlined if asked) in a cell of the given width, spanning columns if asked.
src/lib/templates/oak-doc/word-table-row.ts — A table row that does not split across pages (and repeats at the top of each page when it is the header).
src/lib/templates/oak-doc/person-include-key.ts — The reserved answer that ticks a person into their section's list. A section with no one ticked lists everyone; with some ticked, only them.
src/lib/templates/oak-doc/included-people.ts — The people who stay in a section's list: the ones ticked, or everyone when no one is ticked.
src/lib/templates/oak-doc/is-corporate-item.ts — True for a listed person that is a company
src/lib/templates/oak-doc/agreement-field-values.ts — The dates and term an engagement letter reads from its batch
src/lib/templates/oak-doc/is-list-field-tag.ts — True for a field about one entry of a list, an agreement's signers and representatives too
src/lib/templates/oak-doc/list-field-controls.ts — Every place a Word file prints a field: how, and the conditions it stands in
src/lib/templates/oak-doc/print-control-value.ts — A value as a field of a Word file prints it, in its date pattern and case
src/lib/templates/oak-doc/read-control-style.ts — The date pattern and case one field of a Word file asks for
src/lib/templates/oak-doc/word-date-pattern.ts — A date pattern as Word reads it, whatever the capitals of its day and year
src/lib/backup/restore/is-restorable-word-file-key.ts — A Word file in a backup may go back only to a template folder, or to a restored generated document's own folder when its record names that key.

## src/lib/version
src/lib/version/build-env-for-phase.test.ts — Tests: build facts only for a build or dev start, with a safe fallback
src/lib/version/build-info.ts — Type: the version, commit and build time a build was made from
src/lib/version/compare-versions.ts — Compares two [major, minor, patch] versions as numbers
src/lib/version/create-update-checker.ts — The update checker: remembers the last answer, one request at a time, a manual check at most once a minute, background refresh after an hour
src/lib/version/build-env-for-phase.ts — The build facts for next.config.ts, only for a build or dev start, with an empty fallback if anything fails
src/lib/version/failure-kind-of.ts — Whether a failed request was a missing repository, GitHub's request limit or something else
src/lib/version/failure-message.ts — The plain-English line for each kind of failed check
src/lib/version/failure-reason-of.ts — A short cause for the log (network code, timeout or message), never a response body
src/lib/version/fetch-release-tags.ts — Reads a GitHub repository's tag names (10 s limit, size cap, no redirects or cookies, zod-checked)
src/lib/version/get-build-info.ts — The built version, full and short commit and build time, with a fallback when they are missing
src/lib/version/get-build-info.test.ts — Tests for the build facts: git commit reading, the build env and the fallback
src/lib/version/get-update-checker.ts — The one update checker of this process
src/lib/version/make-build-env.ts — The build facts next.config.ts fixes into the built code
src/lib/version/make-update-check.ts — Turns the GitHub tag list into the status the About page shows
src/lib/version/parse-release-tag.ts — Reads a vX.Y.Z tag; anything else (pre-releases) is null
src/lib/version/pick-latest-tag.ts — The highest vX.Y.Z tag in a list
src/lib/version/read-capped-body.ts — Reads a response body as text, failing when it is larger than a limit
src/lib/version/read-git-commit.ts — The checkout's current commit via git rev-parse HEAD (argument list, no shell); null without git or .git
src/lib/version/read-update-settings.ts — UPDATE_CHECK_ENABLED and UPDATE_CHECK_REPO: on with a repository, or off with a reason
src/lib/version/release-tags.test.ts — Tests for tag parsing, version comparison and picking the latest tag
src/lib/version/update-check-types.ts — Types for the update check answer and its fetcher, and the "Couldn't reach GitHub" text
src/lib/version/update-checker.test.ts — Tests for every update status, the cache and one-minute guard, size cap, timeout and failures
src/lib/version/update-settings.test.ts — Tests for the update check's environment settings
src/lib/crypto/id-number/id-number.bugs.test.ts — Property tests for ID number masking, short-number storage, ID keys and the check letter (fixed bugs)
src/lib/http/content-disposition.bugs.test.ts — Property tests that any file name gives a valid download header (fixed bug)
src/lib/http/redirect-hosts.bugs.test.ts — Property tests for redirect hosts, IPv6 rate-limit buckets and the secure rule (fixed bugs)
src/lib/db/escape-like.bugs.test.ts — Property test that an escaped search matches only the typed text (fixed bug)
src/lib/http/client-ip.bugs.test.ts — Property tests that only a signed socket address or a trusted proxy header gives the client IP (fixed bug)
src/lib/http/run-after-response.ts — Runs a task after the response is sent, or at once outside a request
src/lib/http/run-after-response.test.ts — Tests both ways of running it
src/lib/validation/plain-issue-message.bugs.test.ts — Property tests for plain zod messages: bounds and no echoed keys (fixed bugs)
src/lib/backup/restore/safe-migrations.bugs.test.ts — Tests that the restore safe list names real migrations and finds the first unsafe one (fixed bug)
src/lib/error-to-form.bugs.test.ts — Property tests that unexpected errors never show their text in a form (fixed bug)
src/lib/time/time-and-date.regressions.test.ts — Property tests for typed times and dates, the date-and-time box and the past-date warning
src/lib/templates/templates.regressions.test.ts — Property tests for the doubled full stop and blank template content
src/lib/markdown/markdown.regressions.test.ts — Property tests for safe links, the exported answer and open code fences
src/lib/labels/labels.regressions.test.ts — Property tests for plurals and readable file and envelope names
src/lib/score/score.regressions.test.ts — Property tests for the Ask Score question id and the trigger origins
src/lib/sort/sort.regressions.test.ts — Property tests for sorting, selection pruning, paging and id chunks
src/lib/validation/validation.regressions.test.ts — Property tests for shareholding total, SSIC, name match, choices, date range and reveal reason
src/lib/time/money.invariants.test.ts — Money invariants: cents and amount text, shown money, percentages
src/lib/time/calendar.invariants.test.ts — Calendar invariants checked for every day 2000 to 2100: date text, Singapore day, months, holidays, business days
src/lib/time/singapore-local-to-iso.test.ts — Test: singaporeLocalToIso
src/lib/time/singapore-local-to-iso.ts — "YYYY-MM-DDTHH:mm" read as Singapore wall-clock time (UTC+8, no daylight saving), returned as the ISO instant
src/lib/sort/sort.invariants.test.ts — Sorting and paging invariants
src/lib/crypto/id-number/id-number.invariants.test.ts — ID number masking, check letter and normalising invariants
src/lib/templates/escaping.invariants.test.ts — Escaping invariants: HTML, links, sanitiser, CSV cells, download headers, file names
src/lib/templates/field-look/date-patterns.ts — The ways of printing a date a person picks from, as the patterns format-pattern-date.ts reads; a field can have any other pattern of the same parts too (is-field-date-pattern.ts)
src/lib/templates/field-look/asked-dates.ts — The dates a template can ask for, in Insert field
src/lib/templates/field-look/asked-date-looks.ts — The looks offered for one, right after it
src/lib/templates/field-look/field-ground.ts — The green ground of a field in a preview, as an inline style
src/lib/templates/field-look/field-placeholder.ts — What stands for a field in a template or preview: its plain name, and an example of the date look it prints in
src/lib/templates/field-look/field-placeholder.test.ts — Tests that two looks that print differently are shown differently
src/lib/templates/field-look/field-look-of.ts — How a field with these marks prints, or null: as it is typed or recorded
src/lib/templates/field-look/field-look-schema.ts — What the mark of a field may hold when it is saved: a date pattern, keys of the list and nothing else
src/lib/templates/field-look/field-look-types.ts — The mark on the {{key}} text of a template, or on a live field, that says how the field prints its value
src/lib/templates/field-look/is-field-date-pattern.test.ts — Which date patterns a field can have
src/lib/templates/field-look/is-field-date-pattern.ts — Whether a stored value is a date pattern a field can print: only parts of a day, month, year or weekday with plain signs between them, and at least one part
src/lib/templates/field-look/leading-zero-words.ts — What the tooltip of a date field adds when it prints a leading zero
src/lib/templates/field-look/print-field-look.test.ts — How a field prints dates and capitals
src/lib/templates/field-look/print-field-look.ts — A value as its field prints it: in the date pattern and the letters the field asks for, by the code that fills a Word template
src/lib/templates/field-look/split-paragraphs.ts — The printed inside of a paragraph that is one field whose blank lines start new paragraphs: closed and opened again at each, looking the same
src/lib/templates/render-field.ts — A live field of a made document: its value, or its name in the marker when it has none, so the gap is seen
src/lib/templates/render-image.ts — A picture in a made document
src/lib/permissions/permissions.invariants.test.ts — Seeded role invariants for every role pair, and own-property lookups
src/lib/labels/labels.invariants.test.ts — Label invariants for every database enum value, and counts with nouns
src/lib/labels/field-label.test.ts — Tests for fieldLabel
src/lib/labels/field-label.ts — Placeholder key to plain label text ("custom.agm_time" is "AGM time"); a word twice in a row is said once
src/lib/ids/identity.invariants.test.ts — Invariants of ids, tokens, encryption at rest and typed contact details

## SharePoint (Phase 9.3)
src/lib/sharepoint/migrated-filing-note.ts — the note Oakcloud-migrated unfinished filings carry; such rows are history, not listed and not retried
src/lib/jobs/jobs/screening-runs.ts — every minute: Sentroweb checks that wait, and those whose worker is gone
src/lib/jobs/jobs/sharepoint-filing.ts — every 2 minutes: files queued signed copies and finalised generated documents into SharePoint (leased, never overwrites, safe to run twice)
src/lib/sharepoint/avoid-blocked-name.ts — avoidBlockedName(): CON, NUL, COM1, desktop.ini, _vti_ and ~$ names changed so SharePoint accepts them
src/lib/sharepoint/cut-to-length.ts — cutToLength(): text cut to a length without splitting a two-part character
src/lib/sharepoint/file-name-limit.ts — fileNameLimit(): the longest file name a folder's path leaves (whole path under 400)
src/lib/sharepoint/library-path-length.ts — libraryPathLength(): how long an item's path is inside the library, or null
src/lib/sharepoint/parse-relative-folder-path.test.ts — route parsing: trimming, refused shapes, length limits
src/lib/sharepoint/parse-relative-folder-path.ts — parseRelativeFolderPath(): a template route as folders, or null when blank or not usable (Oakcloud rules)
src/lib/sharepoint/quick-xor-hash.ts — quickXorHash(): Microsoft's QuickXorHash of bytes, base64 as Graph shows it
src/lib/sharepoint/quick-xor-hash.test.ts — QuickXorHash against hand-worked cases (no vector is published)
src/lib/sharepoint/reopened-filing-note.ts — the note on a filing closed because its document was reopened
src/lib/sharepoint/send-upload-fragments.ts — sendUploadFragments(): the fragments of an upload in order without a token, resuming from the session's status after a failure
src/lib/sharepoint/sharepoint-needs-person.ts — error: a SharePoint problem waiting never fixes (a file where a folder is needed, no free name)
src/lib/sharepoint/start-upload-session.ts — startUploadSession(): opens an upload session (conflictBehavior fail), null on a name clash
src/lib/sharepoint/upload-file-in-session.ts — uploadFileInSession(): a new file through an upload session at every size; clash gives null, a vanished session starts over once, an abandoned one is cancelled
src/lib/sharepoint/company-folder-search-term.ts — companyFolderSearchTerm(): the company name without Pte. Ltd. and the like (Oakcloud's rule)
src/lib/sharepoint/create-child-folder.ts — createChildFolder(): makes a folder (conflictBehavior fail) or returns the one already there
src/lib/sharepoint/download-drive-item.ts — downloadDriveItem(): a file's bytes through Graph's 302, the download address called without a token, read with a running count and stopped at the size cap whatever the host declares
src/lib/sharepoint/drive-access.ts — type: a Graph token and the library's drive ID
src/lib/sharepoint/drive-item-types.ts — type: the driveItem fields Oakportal reads
src/lib/sharepoint/drive-items-path.ts — driveItemsPath(): the Graph path of one item by IDs
src/lib/sharepoint/ensure-folder-path.ts — ensureFolderPath(): the folder at a path under a parent, made as far as it is missing
src/lib/sharepoint/find-child-item.ts — findChildItem(): the item with a name directly under a folder, or null
src/lib/sharepoint/get-drive-item.ts — getDriveItem(): one item by ID, or null when gone
src/lib/sharepoint/https-url-or-null.ts — httpsUrlOrNull(): a stored address only when it is https
src/lib/sharepoint/is-pdf-item.ts — isPdfItem(): a file whose name says PDF
src/lib/sharepoint/list-child-items.ts — listChildItems(): the items in a folder, up to 25 pages of 200, following only Graph's own nextLinks
src/lib/sharepoint/resolve-drive-id.ts — resolveDriveId(): the connector's Library ID looked up through the site (another site's ID is refused), or the site's default library
src/lib/sharepoint/safe-item-name.ts — safeItemName(): a folder or file name SharePoint accepts (refused characters become -, no trailing period, blocked names changed, cut by whole characters)
src/lib/sharepoint/sharepoint-constants.ts — folder names (Signed documents, Ad hoc signing, Generated documents), name-clash limit, listing limits and filing retry limits
src/lib/sharepoint/sharepoint-drive.test.ts — folders, upload sessions that never replace, clashes at the last fragment, resume after a lost answer or lost session, cancelling, name clashes, lost answers, download without a token and stopped at the cap with no length, the picker's root check (fake drive)
src/lib/sharepoint/sharepoint-names.test.ts — safe names (blocked names, emoji cuts), path limit, search term, suffixed names, https links, backoff
src/lib/sharepoint/squash-name.ts — squashName(): a name for comparing only
src/lib/sharepoint/suffixed-file-name.ts — suffixedFileName(): "Deed (2).pdf" for the second try
src/lib/sharepoint/upload-new-file.ts — uploadNewFile(): puts a file under a free name (suffix on a clash), takes its own earlier upload as done
src/lib/jobs/jobs/firm-calendar-sync.test.ts — The job syncs each workspace as the system, sums the changes, logs a failing workspace without a token and goes on
src/lib/jobs/jobs/firm-calendar-sync.ts — Job (every 30 minutes): updates the firm calendar of each workspace that has the Microsoft 365 calendar on

## src/lib/templates/sections
src/lib/templates/sections/oak-node-schemas.ts — The shared contract: names, attributes and types of oakSection, oakField, oakRef and oakSignature, and a section's rule (zod, strict)
src/lib/templates/sections/find-json-problem.ts — Why a value cannot be stored as JSON and read back the same (depth, characters Postgres refuses, not plain data), or null
src/lib/templates/sections/storable-json-schema.ts — JSON from the browser that can be stored; piped into every shape below
src/lib/templates/sections/find-node-problem.ts — Why editor JSON breaks the contract: node shape, attributes, section places and ids
src/lib/templates/sections/sectioned-doc-schema.ts — sectionedDocSchema (a whole document or template) and sectionNodeSchema (one parked section)
src/lib/templates/sections/renew-section-ids.ts — A copy of a document with new section ids; references inside it follow, the rest is unchanged (server and browser)
src/lib/templates/sections/renew-section-ids.invariants.test.ts — Property tests: new ids, references keep their section, nothing else changes
src/lib/templates/sections/clause-versions-schema.ts — The clauseVersions column: which library sections were current
src/lib/templates/sections/template-version-reason.ts — Why a template or section version was stored, with the words History shows
src/lib/templates/sections/sections-contract.invariants.test.ts — Property tests: valid documents parse and store back the same; what is refused
src/lib/templates/sections/is-section-node.ts — True for a section of a checked document
src/lib/templates/sections/list-sections.ts — The sections of a template, in order; none means one piece that always prints
src/lib/templates/sections/list-pieces.ts — The top level of a document in parts: each section, and each run of text outside them
src/lib/templates/sections/composed-from.ts — Reads which templates one was made from, kept in the history of templates made with the earlier New from sections
src/lib/templates/sections/decide-sections.ts — Which sections a document has and why: required, the person's tick, the batch's tick, the rule, the default. Also names a rule's field that has no answer yet
src/lib/templates/sections/section-rule-values.ts — The values the rules test, read as a {{field}} prints
src/lib/templates/sections/record-code-choices.ts — The record fields stored as a code (entity type, status), with every code and its printed words
src/lib/templates/sections/stored-rule-value.ts — A rule's value as the record stores it, whether written as the code or as it prints
src/lib/templates/sections/record-codes.invariants.test.ts — Every such field and code: a rule compares the stored code; finds a field missing from the list
src/lib/templates/sections/apply-sections.ts — The document with only the sections that are on; one without sections comes back as the same object
src/lib/templates/sections/fields-by-section.ts — Every field of a template, inside its library sections too, with the sections that use it, whether text outside them does, and the sections it decides (stored in placeholders)
src/lib/templates/sections/is-yes-no-rule.ts — Whether a Yes or a No, spelled as they print, answers a rule
src/lib/templates/sections/fields-in-use.ts — The fields one document prints and asks for, given its sections
src/lib/templates/sections/fields-in-use.invariants.test.ts — Properties: every blank is counted, and an off section's fields and ID numbers are not
src/lib/templates/sections/certain-field-keys.ts — The fields that print whatever is ticked
src/lib/templates/sections/list-printed-blocks.ts — The blocks a document can print, library sections put in, nothing filled in
src/lib/templates/sections/printed-template-text.ts — The template text one document prints, searched for ID-number fields
src/lib/templates/sections/batch-section-ticks-schema.ts — The section ticks of a batch: for all, and per company
src/lib/templates/sections/split-by-headings.ts — "Turn headings into sections": the proposed sections, or null
src/lib/templates/sections/trim-title.ts — A section name of one line and at most 200 characters
src/lib/templates/sections/title-of-text.ts — A name for text that has none: "Date line", "Signatures", or its first whole words
src/lib/templates/sections/title-of-text.test.ts — Tests for the names given to loose text
src/lib/templates/sections/unwritten-sections.ts — The switched-on sections that would print without their words, however deep the gap is
src/lib/templates/has-words.ts — Whether a text has anything in it that prints
src/lib/templates/prints-nothing.ts — Whether a template is still empty, so no document is made from it
src/lib/templates/prints-nothing.test.ts — Tests for it
src/lib/templates/sections/new-section-attrs.ts — The settings a section starts with
src/lib/templates/sections/new-section-id.ts — A new section id, in the browser or on the server
src/lib/templates/sections/is-oak-inline.ts — True for a live field or a reference, the pieces inside a line
src/lib/templates/sections/holds-oak-node.ts — True when an Oakportal node sits anywhere in any JSON
src/lib/templates/sections/template-node-types.ts — The nodes and marks a sectioned template may hold; a test compares them with the editor
src/lib/templates/sections/find-unknown-node.ts — Why a sectioned template holds something the editor cannot show, or null
src/lib/templates/sections/find-open-repeat.ts — Why a repeat is not whole inside one section, naming the place, or null
src/lib/templates/sections/is-rule-field.ts — True when a section's rule may test a field
src/lib/templates/sections/find-template-doc-problem.ts — Why a template cannot be saved, or null; one without sections is not looked at
src/lib/templates/sections/find-template-doc-problem.test.ts — Tests for what a save refuses, the note on dead references and the library section mark
src/lib/templates/sections/template-text-problem.ts — Why a template's text can't be published, asked the same way by the page and by the server
src/lib/templates/sections/list-refs.ts — The section id of every reference under a node
src/lib/templates/sections/dead-refs-note.ts — What a save says when references point to deleted sections, or null
src/lib/templates/sections/section-clause.ts — The library section a section consists of, or null
src/lib/templates/sections/section-label.ts — A section's name on screen, "Untitled section" when it has none
src/lib/templates/sections/document-sections-schema.ts — The sections of one document where they are not simply its template's: order, and those added
src/lib/templates/sections/is-added-section.ts — True for a section that was added to one document
src/lib/templates/sections/new-added-id.ts — A new id for one
src/lib/templates/sections/arrange-sections.ts — A template as one document has it: its order and the sections added
src/lib/templates/sections/cut-at-signatures.ts — Where the signatures of a text without sections start
src/lib/templates/sections/name-whole-text.ts — The parts of a text as sections, cut above its signatures when one was added there
src/lib/templates/sections/signed-text-id.ts — The id of the part from the signatures on
src/lib/templates/sections/arrange-ids.ts — Names in another order; new ones stay by their neighbours
src/lib/templates/sections/name-loose-text.ts — Loose text between sections as sections that always print
src/lib/templates/sections/read-item-arrangement.ts — The arrangement stored with a document of a batch
src/lib/templates/sections/section-rule-text.ts — A rule in words: "Nominee director is Yes"; a stored code shows as it prints
src/lib/templates/sections/rule-field-label.ts — A rule's field in words, for the editor and the history
src/lib/templates/sections/describe-section-use.ts — How a section is used, in a line: "Off by default · on when Nominee director is Yes"
src/lib/templates/sections/question-key.ts — The field key for a question typed as words, or null
src/lib/templates/sections/section-ticks-query.ts — Ticks as the query of the preview link
src/lib/templates/sections/read-section-ticks.ts — The ticks in a preview link; junk is left out
src/lib/templates/sections/section-links.test.ts — Tests for ticks in a link and the key of a typed question
src/lib/templates/sections/decide-sections.invariants.test.ts — Every combination of use, ticks, rule and answer; property tests on whole documents
src/lib/templates/sections/section-printing.invariants.test.ts — Property tests: required sections print as plain text did, off ones leave no trace, headings split without a change, fields per section
src/lib/templates/sections/sectionless-output.test.ts — Snapshots written before sections existed: the seed templates print and are stored as they were
src/lib/templates/sections/__snapshots__/sectionless-output.test.ts.snap — Those snapshots; never update them for a change to sections
src/lib/templates/sections/holds-node-type.ts — True when a node of this type sits in the text

## src/lib/live-doc
src/lib/live-doc/sections/base-section-attrs.ts — The settings of a document's sections in its order, without each person's copy
src/lib/live-doc/sections/follow-parts.ts — The document somebody wrote in (mine) with its numbered headings joined to what stands under them as the template has it now (fresh, join-numbered-parts.ts): only those settings change, no word, so a draft from before the two…
src/lib/live-doc/text-section-attrs.ts — The settings of the sections in a text, in order
src/lib/live-doc/live-field-names.ts — What a live document calls these fields, by key, as far as it says so itself
src/lib/live-doc/list-code-answers.ts — The answers and people's details of a document that hold a code, with what they are called
src/lib/live-doc/asked-code-answers.ts — Those of the answers with a code that a section which is on asks for now
src/lib/live-doc/live-item-specs.ts — What a live document asks about each person of its lists, by the fields made in its template, as the questions asked once are given
src/lib/own-value.ts — What a record holds under a name that somebody chose, such as the key of a field; undefined for what every object only inherits ("constructor")
src/lib/live-doc/chosen-sections.ts — The sections a person ticks: every one but people's copies
src/lib/live-doc/count-dead-refs.ts — How many references point to a section that is not in the text
src/lib/live-doc/list-field-attrs.ts — Every field some blocks print, also those in what a signature block signs as
src/lib/live-doc/list-live-fields.ts — Every field the text of a live document prints, in order, each with its person
src/lib/live-doc/live-scope.ts — The values a section prints its signature roles with, and the person it is for
src/lib/live-doc/live-state-schema.ts — The liveState of a live document: values, sections, people, their order, and its types
src/lib/live-doc/find-live-state-problem.ts — Why the parts of a live state disagree (order, parked sections, unmasked ID numbers, a person listed twice), or null
src/lib/live-doc/document-version-reason.ts — Why a document version was stored, with the words History shows
src/lib/live-doc/document-version-label.ts — What made a document version, in words
src/lib/live-doc/document-version-summary.ts — What a restore puts back that has no column: page size and the fields then missing or blank
src/lib/live-doc/live-state.invariants.test.ts — Property tests: valid states parse and store back the same; what is refused
src/lib/live-doc/apply-live-rules.ts — Decides the sections again after a value changed and says which moved; a person's tick stays
src/lib/live-doc/blank-keys.ts — The names of the fields still blank in the text, each once, for the notes on the generation record
src/lib/live-doc/blank-role.test.ts — What somebody signs as, while it is empty, prints as every other empty field
src/lib/live-doc/left-blank-keys.ts — The names of the details of people that are empty and print nothing: told, and in nobody's way
src/lib/live-doc/live-field-key.ts — The name of a live field in the notes on the generation record
src/lib/live-doc/check-live-json.ts — The text and values of a live document as sent or stored, checked
src/lib/live-doc/field-input-value.ts — A printed value as its box takes it: "1 Dec 2026" as "2026-12-01", "2:30 pm" as "14:30", "Yes" as "yes", "S$2,400.00" as "2,400.00"
src/lib/live-doc/field-source.ts — Where the value of a template field comes from when a document is made: the records Oakportal reads itself, an engagement letter's agreement, else the batch
src/lib/live-doc/find-blanks.ts — Every place in the text whose field has no value, in order
src/lib/live-doc/change-live-text.ts — A change made to all text of a live document, also what is off, taken out or a pattern
src/lib/live-doc/find-masked-ids.ts — Whose ID numbers the printed page shows with dots
src/lib/live-doc/is-id-name.ts — Whether a person's detail is an ID number
src/lib/live-doc/list-signature-nodes.ts — Every signature block under a node, in order
src/lib/live-doc/sign-keys.invariants.test.ts — Property tests that a signature line's key stays with its role and person whatever is changed
src/lib/live-doc/find-live-change-problem.ts — Why a changed document cannot have come from the stored one, or null
src/lib/live-doc/find-live-doc-problem.ts — Why a text and its values do not belong together, or null
src/lib/live-doc/fixed-live-parts.ts — What no edit may change: which questions, sections and people there are, how each question works, and each section's own settings
src/lib/live-doc/typed-resolution-copies.ts — The typed or blank resolutions that stand in a document where its template keeps its place for them
src/lib/live-doc/carry-typed-resolutions.ts — What somebody wrote or changed in typed resolutions, their headings and wordings too, for the sections the list makes of them
src/lib/templates/resolutions/typed-link-problem.ts — Why a text somebody typed as a resolution is refused: it holds the code of a section
src/lib/templates/resolutions/switched-by-place.ts — Resolutions of an older draft whose place or subject was switched off stay off, each by itself
src/lib/live-doc/write-out-fields.ts — Text of a live document with some of its fields as plain words
src/lib/live-doc/list-field-nodes.ts — Every live field under a node, in the order they are read
src/lib/live-doc/list-printed-ids.ts — The ID numbers the text prints: whose each one is, and the field's name as the audit gives it ("officer.idNumber")
src/lib/live-doc/live-change-summary.ts — What an edit changed, for the audit and History: counts, field keys and section ids, never a value, a name or the wording
src/lib/live-doc/live-doc.invariants.test.ts — Property tests: a live document prints as its template did, a section off and on is the same, values print as typed
src/lib/live-doc/live-document.ts — Type LiveDocument: the text and its values
src/lib/live-doc/live-pieces.ts — What a live document prints, piece by piece, each with whose copy it is
src/lib/live-doc/live-block-owner.ts — Who stands in the key of a signature block when the listed person was replaced
src/lib/live-doc/live-sign-places.ts — The lines to fill in of a live document's signature blocks and whose they are, as its paper marks them
src/lib/live-doc/live-field-specs.ts — The questions of a live document as the field boxes and the person and fee pickers take them
src/lib/live-doc/live-field-texts.ts — What each field under a node prints, by the node itself
src/lib/live-doc/live-node-types.ts — The node and mark types a live document may hold
src/lib/live-doc/live-questions.ts — The questions the ticked sections need, with their places and whether one decides a section
src/lib/live-doc/live-section-nodes.ts — Every section of the document in its own order, from the text when it is on and from the state when it is off
src/lib/live-doc/live-source-text.ts — Where a value came from, in words: "Typed by ZZ Marcus", "Kopi Lane Holdings's record". name is the person who set it, note the record it was copied from
src/lib/live-doc/make-live-document.ts — A live document from a template
src/lib/live-doc/make-live-people.ts — The lists of the template data ("officers") as the people of a live document, with who each row of the data became. idKeys says whose record each row was read from, in the same order; one row's key never changes while the document lives
src/lib/live-doc/person-field-label.ts — What one detail of a listed person is called: "ID number" for the officers' idNumber
src/lib/live-doc/print-field-value.ts — A typed value as it prints, exactly as the batch would print it
src/lib/live-doc/printed-live-value.ts — A value as it prints, with the full ID number where one is given
src/lib/live-doc/read-live-field.ts — What a field in the text stands for now, or null when the document has no such field
src/lib/live-doc/ref-target.ts — The section a reference means: a copy answers for the repeated section it came from
src/lib/live-doc/render-live-html.ts — The printed text of a live document: the same HTML the template gave, with today's values, numbers and page breaks
src/lib/live-doc/role-field.ts — The field a {{key}} in a signature block stands for, by whose copy it is in
src/lib/live-doc/same-json.ts — True when two JSON values say the same
src/lib/live-doc/section-place.ts — Where a section that is switched on goes among the sections of the text: before the first one that comes later in the document's own order
src/lib/live-doc/set-field.ts — Gives one field a new value everywhere it stands
src/lib/live-doc/with-effective-date.ts — A live document with the effective date its agreement or a person gives today
src/lib/live-doc/with-effective-date.test.ts — Property test: only what a person typed or the agreement says now prints
src/lib/live-doc/effective-date-change-text.ts — Why a draft shows another effective date than it printed last, in a sentence
src/lib/live-doc/date-instead-text.ts — Where the effective date comes from that Save puts in the place of a blank, in words
src/lib/live-doc/agreed-value.ts — Type: what the agreement of a document gives for one of its fields, and where it came from
src/lib/live-doc/settle-alias-roles.ts — Fills what a signature block inside an {{#each}} signs as when the document is made
src/lib/live-doc/stamp-live-changes.ts — The edited document with who and when written on each value that changed; the others keep what was stored
src/lib/live-doc/text-section-ids.ts — The ids of the sections that stand in the text, in order
src/lib/live-doc/toggle-section.ts — Switches a section on or off, keeping its text and place
src/lib/live-doc/token-nodes.ts — A template node as a live document holds it: each {{field}} becomes a live field with the marks of its text
src/lib/live-doc/is-typed-id-key.ts — Whether an ID number was typed for this document instead of read from a record
src/lib/live-doc/list-own-ids.ts — The ID number fields whose value stands for no record: the questions, and numbers typed over a listed person's
src/lib/live-doc/mask-typed-ids.ts — Masks the ID numbers a person typed and gives the full ones, by key, to keep on the batch item
src/lib/live-doc/live-placeholder-data.ts — The values automations read, with the answers the live document has now
src/lib/live-doc/live-field-places.ts — How many places of the text show each question, and the keys that only stand elsewhere
src/lib/live-doc/live-year-end.ts — The financial year a live document is about, from the questions its sections ask now
src/lib/live-doc/drop-other-year-fees.ts — Blanks the directors' fees when the document is about another year than the saved one
src/lib/live-doc/live-join.test.ts — Tests typed ID numbers, repeat names, the year question, lines of a value and automation values in live documents
src/lib/live-doc/is-blank-field.ts — True for a field without a value that somebody has to fill in
src/lib/live-doc/is-emptied-line.test.ts — Which empty line of a section still prints
src/lib/live-doc/is-emptied-line.ts — Whether the only paragraph of a section is what is left when somebody took its text away, which prints nothing
src/lib/live-doc/stamp-live-letter.ts — A changed live document as it is stored: its fonts and sizes print by the rule of the document it was made from
src/lib/live-doc/live-letter.test.ts — Tests that a live document takes its template's font, keeps it through a save, and refuses a font not on the list
src/lib/live-doc/align-live.ts — The page a person made their documents from (shown), told in the terms of the document the server makes from the same answers (made): each value that reads the same is the server's own, with its source and owner, and only one that was typed may read otherwise
src/lib/live-doc/align-live.test.ts — Tests that a record's value that starts with a space is the same value, and that a changed one is named
src/lib/live-doc/has-own-wording.ts — Whether somebody changed more in a document than its answers: words, looks, a detail of a listed person, or a value no batch may change
src/lib/live-doc/hidden-contact-value.ts — What stands in the preview of a document for a contact's detail that this person may not read. The made document has the detail itself
src/lib/live-doc/hide-contact-fields.ts — A listed person as somebody who may not read contacts gets them: what is read from the contacts reads the same for everyone, blank or not
src/lib/live-doc/hide-contact-values.ts — The document as somebody who may not read contacts gets it before it is made: every detail that comes from there reads the same, a blank one too, so not even that one is blank is told
src/lib/live-doc/is-page-only-value.ts — Whether a value was typed in the text of one document and is no answer of a batch: over a detail of a picked person, over a record value no batch may change (a UEN, a contact's name), or a blank over one, because a batch without an answer prints what the record says. It belongs to that document like its wording
src/lib/live-doc/is-record-detail.ts — Whether a field shows a detail Oakportal reads from its records itself (the company, its contact, the firm, today's date), so that the page lists it under the record details and not among the questions
src/lib/live-doc/only-on-page-note.ts — The note on a value typed over a detail of a picked person (another address, say) in a document that is not made yet: the pick stays the answer, and only this page reads otherwise. It is never stored with a document
src/lib/live-doc/refill-live.invariants.test.ts — Tests: answers and a person's own wording
src/lib/live-doc/refill-live.ts — The document made from the answers as they are now (fresh), with the words somebody wrote in it before (mine): the text, also of the sections that are off, is mine; its people, sections and values are fresh
src/lib/live-doc/shown-text.ts — What a document shows, as one text to compare or to take a fingerprint of: its words, values, sections and people
src/lib/live-doc/wordless-resolutions.ts — The resolutions of a live document that print and say nothing but their name
src/lib/live-doc/follow-sections.ts — A document somebody wrote in, with the sections its answers give it now: moved, new and taken out ones, each with its own words
src/lib/live-doc/follow-sections.invariants.test.ts — Property tests: own words stay with their section whatever happens to the resolutions
src/lib/live-doc/open-points.ts — What is still open in a live document: blanks, empty lists, somebody not chosen, resolutions without words, places of a question that is gone. The one answer for page, Finalise, envelope, automation and Score
src/lib/live-doc/open-points.test.ts — Tests what counts as open in a document
src/lib/live-doc/count-open-points.ts — How many things are open in a document
src/lib/live-doc/open-points-text.ts — Names what is open in a document in one sentence
src/lib/live-doc/own-section-words.ts — The words somebody wrote in an added section, for that section as the library has it now
src/lib/live-doc/write-out-gone-fields.ts — Fields a document has no question for any more, as the words they said
src/lib/live-doc/gap-text.ts — What stands in a text where a question is gone and nothing was answered
src/lib/live-doc/list-gaps.ts — Those places in a document, which keep it from being complete

## src/lib/live-doc/sections
src/lib/live-doc/sections/live-section-rows.ts — The sections of a document as the rows of its list, numbered over what prints
src/lib/live-doc/sections/section-rule-reason.ts — Why a rule has a section on or off, in a few words for its row
src/lib/live-doc/sections/section-rule-reason.test.ts — Tests for those words: a long, an empty and a hidden answer, and sections no rule decided
src/lib/live-doc/sections/section-groups.ts — Sections that move and switch as one: a resolution with its parts
src/lib/live-doc/sections/row-of-section.ts — The row a section of the text belongs to
src/lib/live-doc/sections/base-section-ids.ts — The sections of a document without the copies for each person
src/lib/live-doc/sections/arrange-live.ts — A document with its sections in this order
src/lib/live-doc/sections/move-live-section.ts — One row to another place
src/lib/live-doc/sections/switch-live-section.ts — One row on or off, with its parts and their words
src/lib/live-doc/sections/add-live-sections.ts — A document with sections the server made for it, what it already says kept
src/lib/live-doc/sections/order-with-added.ts — The order with new sections at a place in the list; numbered ones where the document keeps its resolutions, never under the signatures
src/lib/live-doc/sections/order-with-added.invariants.test.ts — Property tests: an added numbered section never goes under the signatures
src/lib/live-doc/sections/remove-live-sections.ts — A document without these sections, and without a list of people only they were for
src/lib/live-doc/sections/live-section-piece.ts — One section as a document of its own, to put back later
src/lib/live-doc/sections/with-new-words.ts — A document somebody wrote in, with the newer text of its template in every section nobody changed
src/lib/live-doc/sections/with-new-words.invariants.test.ts — Property test of that
src/lib/live-doc/sections/unprintable-kept.ts — The sections, by name, that would keep a place which can't print beside what somebody wrote
src/lib/live-doc/sections/wrap-whole-text.ts — A text without sections as one that always prints, or as two when one was added above its signatures
src/lib/live-doc/sections/join-sent-sections.ts — The stored document with the sections somebody added or took out, to compare an edited one with
src/lib/live-doc/sections/keep-sent-parts.ts — What of an added section a saved document may say by itself
src/lib/live-doc/sections/leads-to-resolutions.ts — Whether a section is a headline for resolutions by its own words
src/lib/live-doc/sections/no-resolution-need.ts — The heading of resolutions with none on under it, in words
src/lib/live-doc/sections/live-sections.invariants.test.ts — Property tests: any order, switches, adds, answers and people
src/lib/live-doc/sections/one-section.invariants.test.ts — Property tests: one row switched, taken out and put back, and what the sections still need
src/lib/live-doc/sections/opens-with-greeting.ts — Whether a section starts with a greeting ("Dear Sir")

## src/lib/templates/fields
src/lib/templates/fields/field-type-labels.ts — Field types in words, for the Field types card and the history
src/lib/templates/fields/as-field-type.ts — The field type a stored value names, or null
src/lib/templates/fields/document-year-end.ts — The financial year a document is about, from its own year-end question
src/lib/templates/fields/document-year-end.test.ts — Tests for documentYearEnd
src/lib/templates/fields/definition-key.ts — The key a stored template field definition is for
src/lib/templates/fields/field-spec.ts — Types: a field's type, choices, label and where the type came from
src/lib/templates/fields/field-value-problem.test.ts — Tests for field-value-problem
src/lib/templates/fields/field-value-problem.ts — Why a typed value does not suit its field type, or null (guessed types never refuse)
src/lib/templates/fields/format-field-value.test.ts — Tests for format-field-value
src/lib/templates/fields/format-field-value.ts — How a value of a field type prints (date, time, grouped amount and count, number as typed, yes or no)
src/lib/templates/fields/format-field-values.test.ts — Tests for format-field-values
src/lib/templates/fields/format-field-values.ts — Prints every typed value that has a field type, with the dates behind date fields
src/lib/templates/fields/infer-field-type.test.ts — Tests for infer-field-type
src/lib/templates/fields/infer-field-type.ts — Guesses a field type from its key and label
src/lib/templates/fields/is-unknown-field.ts — Whether nobody knows what a field stands for: no record fills it in and its name is no question
src/lib/templates/fields/is-unknown-field.test.ts — Property test of that, and of the names in messages
src/lib/templates/fields/missing-field-name.ts — What an empty field is called in a message: in words, or as it was typed when nobody knows it
src/lib/templates/fields/is-date-key.test.ts — Tests for is-date-key
src/lib/templates/fields/is-date-key.ts — True for a placeholder key that asks for a day
src/lib/templates/fields/is-list-definition.test.ts — Tests for is-list-definition
src/lib/templates/fields/is-list-definition.ts — True for a template entry that names a repeating list, not a value to ask for
src/lib/templates/fields/keep-field-settings.test.ts — Tests that saving keeps the labels of choices
src/lib/templates/fields/merge-field-settings.test.ts — Tests for merge-field-settings
src/lib/templates/fields/merge-field-settings.ts — Writes the field types set in Oakportal into the template's definitions
src/lib/templates/fields/keep-field-settings.ts — Carries the set field types over to a question list rebuilt from the text
src/lib/templates/fields/describe-field-type.ts — A question's type in words: "Choice: Office, Online"
src/lib/templates/fields/merge-field-specs.test.ts — Tests for merge-field-specs
src/lib/templates/fields/merge-field-specs.ts — One field spec per key across the chosen templates
src/lib/templates/fields/normalise-field-value.test.ts — Tests for normalise-field-value
src/lib/templates/fields/normalise-field-value.ts — A saved text value as its control holds it
src/lib/templates/fields/parse-field-choices.ts — A definition's choice options, without blanks or repeats
src/lib/templates/fields/read-field-specs.test.ts — Tests for read-field-specs
src/lib/templates/fields/yes-no-choices.ts — The answers of a yes or no question, as they print
src/lib/templates/fields/read-field-specs.ts — The type, label and choices of each asked key from a template's definitions
src/lib/templates/fields/setting-matches-entry.ts — True when a template entry is the definition of a key
src/lib/templates/fields/store-field-choices.ts — Choices as they are stored: plain text, or value and label where they differ

## src/lib/templates/company-answers
src/lib/templates/company-answers/company-answer-types.ts — Types of the person and fee questions each company answers, and the groups that may be picked
src/lib/templates/company-answers/company-answers-schema.ts — zod schema of the answers, by company then question
src/lib/templates/company-answers/company-answers.invariants.test.ts — Properties of the questions, people offered, labels and defaults
src/lib/templates/company-answers/current-company-answer.ts — A kept answer when it still holds, else nothing
src/lib/templates/company-answers/default-company-answer.ts — The only person who fits, or the named service's single fee
src/lib/templates/company-answers/people-for-question.ts — The people one question offers, each once under their first heading
src/lib/templates/company-answers/person-base-key.ts — The key a person's other details share
src/lib/templates/company-answers/person-detail-names.ts — The details a picked person supplies, and which print an ID number
src/lib/templates/company-answers/person-id-fields.ts — The ID-number fields the person questions supply
src/lib/templates/company-answers/person-option-labels.ts — One line per person, never two the same
src/lib/templates/company-answers/person-question-label.ts — What a person question is called when it was given no name ("New director")
src/lib/templates/company-answers/questions-in-use.ts — The person and fee questions some fields need, with only those details
src/lib/templates/company-answers/split-company-questions.ts — Parts a batch's values into shared ones and per-company questions
src/lib/templates/company-answers/with-default-answers.ts — The answers with a default filled in for each question that has none yet. An answer already there, even "nothing on purpose", is kept. Gives back the same object when nothing was filled

## src/lib/templates/party
src/lib/templates/party/default-picks.test.ts — Tests for default-picks
src/lib/templates/party/default-picks.ts — Who is ticked when a people list opens
src/lib/templates/party/offered-parties.ts — Whom a list of people offers from the parties of a company
src/lib/templates/party/single-picker-labels.ts — The plain names of the single-person pickers
src/lib/templates/party/group-party-rows.ts — Groups officer and shareholder rows that are one person, under their pick key
src/lib/templates/party/is-pick-supplied-key.test.ts — Tests for is-pick-supplied-key
src/lib/templates/party/is-pick-supplied-key.ts — True for a value a picked person supplies (selectedContact.name and the like)
src/lib/templates/party/legacy-answers-to-picks.test.ts — Tests for legacy-answers-to-picks
src/lib/templates/party/legacy-answers-to-picks.ts — Moves answers saved by name onto people keys
src/lib/templates/party/merge-parties.test.ts — Tests for merge-parties
src/lib/templates/party/merge-parties.ts — One line per person across officers and shareholders
src/lib/templates/party/whose-rows.ts — Whose each post and holding of a company is, by the rule of groupSamePerson
src/lib/templates/party/part-old-picks.ts — The picks of an old draft, whose key stood for everybody of one name, as a key for each record
src/lib/templates/party/part-old-picks.test.ts — Tests and a property test of that
src/lib/templates/party/tell-apart.ts — What tells people of one name apart, in words: masked ID, email, address or nationality
src/lib/templates/party/whose-rows.invariants.test.ts — Property test: two rows are one person only by contact or ID number
src/lib/templates/party/party-rule.test.ts — Tests for party-rule
src/lib/templates/party/party-rule.ts — For a list or single picker tag: its sources, roles and whether everyone is listed
src/lib/templates/party/document-list-rule.ts — The same for a list of one document, which may choose anybody as signer or representative of an agreement
src/lib/templates/party/new-person-mark.ts — How the key of somebody typed for one document starts
src/lib/templates/party/lists-of-template.ts — The lists of people of a batch with the questions one template asks itself
src/lib/templates/party/is-new-person.ts — Whether a key is of somebody typed for one document
src/lib/templates/oak-doc/phone-after-email.ts — A phone number as it stands right after an email
src/lib/templates/party/party-types.ts — Types: people offered, picking rules and picks
src/lib/templates/party/party-record-keys.ts — Every key a person's records can be picked by
src/lib/templates/party/pick-tags-of.ts — The lists and single pickers a Word file asks people for
src/lib/paging/picker-page-size.ts — rows per page in the pickers
src/lib/paging/slice-page.test.ts — Tests slicePage
src/lib/paging/slice-page.ts — slicePage(): one page of a list in memory, page clamped
src/lib/sharepoint/clients-folder-label.ts — the clients folder setting as people read it
src/lib/sharepoint/clients-folder-segments.ts — the folder names of the clients folder setting
src/lib/sharepoint/folder-crumb.ts — type: one part of a folder path
src/lib/sharepoint/folder-address.test.ts — Tests folderAddress
src/lib/sharepoint/folder-address.ts — folderAddress(): a folder's web address in one comparable form
src/lib/sharepoint/linked-folder-label.test.ts — Tests linkedFolderLabel
src/lib/sharepoint/linked-folder-label.ts — a linked folder's path from the clients folder down, from its web address
src/lib/sharepoint/new-folder-name-problem.test.ts — Tests newFolderNameProblem
src/lib/sharepoint/new-folder-name-problem.ts — why SharePoint would not take a typed folder name, or null
src/lib/templates/party/offered-to.ts — Whom one company offers for a list, each once: its officers first, then the shareholders who are not among them
src/lib/templates/party/added-pick-mark.ts — The mark on a pick somebody made by hand
src/lib/templates/party/added-pick.ts — The pick of somebody added to a list by hand, whatever the list is for
src/lib/templates/party/pick-for.ts — The pick to keep for a person who stands in a list now
src/lib/templates/party/pick-record-key.ts — The record a pick names, added by hand or not

## src/lib/forms
src/lib/forms/id-number-kept-note.test.ts — Tests the note about a saved ID number
src/lib/forms/id-number-kept-note.ts — the fixed note about a saved ID number
src/lib/forms/input-type.test.ts — Tests for inputType
src/lib/forms/checks/characters-text.test.ts — Tests for charactersText
src/lib/forms/checks/characters-text.ts — A character count as a short phrase: "1 character", "5 characters" (and "0 characters")
src/lib/forms/checks/check-date-rules.test.ts — Tests for checkDateRules
src/lib/forms/checks/check-date-rules.ts — Checks a typed date against a date question's bounds
src/lib/forms/checks/check-email.test.ts — Tests for checkEmail
src/lib/forms/checks/check-email.ts — Checks a typed email address: one "@", no spaces, a dot after it, at most 254 characters
src/lib/forms/checks/check-field-answer.test.ts — Tests for checkFieldAnswer
src/lib/forms/checks/check-field-answer.ts — Checks one typed answer against its question's type, answer type and rules; returns a plain message or null
src/lib/forms/checks/check-number-rules.test.ts — Tests for checkNumberRules
src/lib/forms/checks/check-number-rules.ts — Checks a typed number against a number question's fixed minimum, maximum and exact value
src/lib/forms/checks/check-phone.test.ts — Tests for checkPhone
src/lib/forms/checks/check-phone.ts — Checks a stored phone value ("+65 91234567", the code included): digits, spaces and the signs + and -, 6 to 15 digits after the code
src/lib/forms/checks/check-text-rules.test.ts — Tests for checkTextRules
src/lib/forms/checks/check-text-rules.ts — Length and text checks (starts, ends, includes, leaves out) in Oakcloud's order
src/lib/forms/checks/check-time-zone.test.ts — Tests for checkTimeZone
src/lib/forms/checks/check-time-zone.ts — Checks a joined time answer: HH:MM from 00:00 to 23:59 and a time zone the system knows
src/lib/forms/checks/date-bounds.test.ts — Tests for dateBounds
src/lib/forms/checks/date-bounds.ts — The allowed range of a date question: fixed, today or relative to another date
src/lib/forms/checks/day-offset.test.ts — Tests for dayOffset
src/lib/forms/checks/day-offset.ts — Days to add to the other date of a relative bound, including the conditional offset
src/lib/forms/checks/field-default-answer.test.ts — Tests for fieldDefaultAnswer
src/lib/forms/checks/field-default-answer.ts — The answer a question starts with, from its default settings (a hidden question too), or null for none
src/lib/forms/checks/input-attributes.test.ts — Tests for inputAttributes
src/lib/forms/checks/input-attributes.ts — The browser attributes of a question (type, length, number and date range) from the same rules the server checks
src/lib/forms/checks/join-phone.test.ts — Tests for joinPhone
src/lib/forms/checks/join-phone.ts — Joins a country code and a phone number into the stored answer, "+65 91234567"
src/lib/forms/checks/join-time-zone.test.ts — Tests for joinTimeZone
src/lib/forms/checks/join-time-zone.ts — Joins a typed time and its zone into the stored answer text, "14:30 Asia/Singapore"
src/lib/forms/checks/read-number-text.test.ts — Tests for readNumberText
src/lib/forms/checks/read-number-text.ts — Reads a typed number the way Oakcloud did (commas and spaces ignored; hex forms refused)
src/lib/forms/checks/read-referenced-answers.test.ts — Tests for readReferencedAnswers
src/lib/forms/checks/read-referenced-answers.ts — Reads the answers a date box depends on from the form's controls, the way the person sees them, skipping switched-off boxes
src/lib/forms/checks/read-time-zone-answer.test.ts — Tests for readTimeZoneAnswer
src/lib/forms/checks/read-time-zone-answer.ts — Reads a stored time answer into its time and zone
src/lib/forms/checks/relative-day-bound.test.ts — Tests for relativeDayBound
src/lib/forms/checks/relative-day-bound.ts — A date bound relative to another date question: months first, then days
src/lib/forms/checks/resolve-day-bound.test.ts — Tests for resolveDayBound
src/lib/forms/checks/resolve-day-bound.ts — Reads one fixed date bound: "today" or a real day
src/lib/forms/checks/split-phone.test.ts — Tests for splitPhone
src/lib/forms/checks/split-phone.ts — Splits a stored phone value into its country code and number
src/lib/forms/checks/time-zone-answer-text.test.ts — Tests for timeZoneAnswerText
src/lib/forms/checks/time-zone-answer-text.ts — A stored time answer as plain text for the staff page and PDF ("2:30 pm, Tokyo")
src/lib/forms/checks/time-zone-label.test.ts — Tests for timeZoneLabel
src/lib/forms/checks/time-zone-label.ts — A time zone name in plain words (Kuala Lumpur, New York)
src/lib/forms/input-type.ts — The input types a form field can carry (Oakcloud's list) and a reader that returns null for anything else

## src/lib/forms/name-check
src/lib/forms/name-check/name-check-types.ts — Types and limits of a name check result, shared with the staff view
src/lib/forms/name-check/name-check-metadata-key.ts — Where a submission keeps its name checks in its metadata (nameCheckResults)
src/lib/forms/name-check/is-name-check-record.ts — True for a plain object (not null, not an array)
src/lib/forms/name-check/read-name-check-text.ts — Reads stored text: trimmed and cut to a length; anything else is empty
src/lib/forms/name-check/read-name-check-records.ts — Reads a result's matching companies, at most ten, with text cut to stored limits
src/lib/forms/name-check/read-name-check-results.ts — Reads a submission's stored name checks, keyed by question
src/lib/forms/name-check/read-name-check-results.test.ts — Tests the stored-checks reader: by key, odd metadata
src/lib/forms/name-check/parse-name-check-result.ts — Reads one stored or sent check result, or null (Oakcloud's shape)
src/lib/forms/name-check/parse-name-check-result.test.ts — Tests result parsing: old results, refusals, reason-code and record limits
src/lib/forms/name-check/parse-name-check-result-map.ts — Reads a submission's results keyed by question, dropping any that do not read
src/lib/forms/name-check/describe-name-check-assessment.ts — The plain-words outcome for each assessment
src/lib/forms/name-check/describe-name-check-reason.ts — The text for a reason code, or null for an unknown one
src/lib/forms/name-check/describe-name-check-for-staff.ts — The outcome of a stored name check in words for staff
src/lib/forms/name-check/describe-name-check.test.ts — Tests wording, unknown reason codes, date text and the unavailable result
src/lib/forms/name-check/make-unavailable-name-check.ts — The result for a check that could not run; never blocks the form
src/lib/forms/name-check/format-name-check-data-as-of.ts — "Register data as of 21 Dec 2026", or null for a missing date
src/lib/forms/name-check/is-name-check-current.ts — True when a result is for the name now typed
src/lib/forms/name-check/is-name-check-current.test.ts — Tests the current-result rule: spaces, a changed name
src/lib/forms/name-check/make-request-gate.ts — Tracks the newest of several requests, so only it may change what is shown
src/lib/forms/name-check/make-request-gate.test.ts — Tests that an older late answer is dropped

## src/lib/forms/options
src/lib/forms/info-tints.test.ts — Test: INFO_TINTS
src/lib/forms/info-tints.ts — The background tints a builder info block can take
src/lib/forms/is-list-input-type.ts — Whether a stored input type is one of the two imported list questions (shareholdings, positions)
src/lib/forms/signature-image.test.ts — Tests for readSignatureImage
src/lib/forms/signature-image.ts — Reads a stored signature answer as a PNG or JPEG data URL (up to 1,000,000 characters); anything else is not an image
src/lib/forms/tint-of-colour.test.ts — Tests for tintOfColour
src/lib/forms/tint-of-colour.ts — Maps a stored colour to the nearest soft tint token (red, amber, green, blue, violet or grey), never printing the colour
src/lib/forms/options/field-choice.ts — One choice of a question as stored, whichever shape it was written in
src/lib/forms/options/read-field-option.test.ts — Tests for readFieldOption
src/lib/forms/options/read-field-option.ts — Reads the choices of a question from its stored options column, whichever shape the import or the builder wrote
src/lib/forms/options/read-one-option.ts — One stored option read as a FieldChoice, leniently
src/lib/forms/options/read-stored-list.ts — The list of choice entries in a stored options column, untouched

## src/lib/forms/read-json
src/lib/forms/read-json/as-json-record.test.ts — Tests for asJsonRecord
src/lib/forms/read-json/as-json-record.ts — A stored Json value as a plain record; anything else is an empty record
src/lib/forms/read-json/read-enum.test.ts — Tests for readEnum
src/lib/forms/read-json/read-enum.ts — One of a fixed list of strings, matched exactly (no trimming, no case folding)
src/lib/forms/read-json/read-hex-colour.test.ts — Tests for readHexColour
src/lib/forms/read-json/read-hex-colour.ts — A hex colour from a stored string, trimmed
src/lib/forms/read-json/read-int.test.ts — Tests for readInt
src/lib/forms/read-json/read-int.ts — A whole number from a stored value
src/lib/forms/read-json/read-percent.test.ts — Tests for readPercent
src/lib/forms/read-json/read-percent.ts — A percentage from a stored number, rounded and kept between 0 and 100
src/lib/forms/read-json/read-string-list.test.ts — Tests for readStringList
src/lib/forms/read-json/read-string-list.ts — A list of short texts from a stored array
src/lib/forms/read-json/read-text.test.ts — Tests for readText
src/lib/forms/read-json/read-text.ts — Trimmed text from a stored value

## src/lib/forms/settings
src/lib/forms/settings/form-settings-patch-schema.test.ts — Tests for formSettingsPatchSchema
src/lib/forms/settings/form-settings-patch-schema.ts — The shape a staff save may send for a form's settings
src/lib/forms/settings/form-settings.ts — Types and defaults for a form's settings (the Form.settings JSON)
src/lib/forms/settings/is-default-completion.ts — True when a completion section holds only Oakcloud's defaults
src/lib/forms/settings/merge-form-settings.test.ts — Tests for mergeFormSettings
src/lib/forms/settings/merge-form-settings.ts — Applies a settings patch to the stored settings, keeping the two draft keys in step
src/lib/forms/settings/merge-settings-section.test.ts — Tests for mergeSettingsSection
src/lib/forms/settings/merge-settings-section.ts — One settings section with a patch applied
src/lib/forms/settings/normalize-recipient-emails.ts — Recipient emails as stored: trimmed, lower-cased, blanks and repeats dropped
src/lib/forms/settings/read-access-settings.test.ts — Tests for readAccessSettings
src/lib/forms/settings/read-access-settings.ts — Whether the form takes responses, and when it closes
src/lib/forms/settings/read-ai-parsing-settings.test.ts — Tests for readAiParsingSettings
src/lib/forms/settings/read-ai-parsing-settings.ts — The AI parsing settings (Oakcloud parseFormAiSettings)
src/lib/forms/settings/read-appearance-settings.test.ts — Tests for readAppearanceSettings
src/lib/forms/settings/read-appearance-settings.ts — The look of the public form (Oakcloud parseFormAppearanceSettings)
src/lib/forms/settings/read-background-image-url.ts — The background image address: http(s) or a plain path; Oakcloud storage routes and keys read as none
src/lib/forms/settings/read-column-widths.ts — Response table column widths from a stored record (Oakcloud parseFormResponseTableSettings)
src/lib/forms/settings/read-completion-settings.test.ts — Tests for readCompletionSettings
src/lib/forms/settings/read-completion-settings.ts — The completion page settings (Oakcloud parseFormCompletionSettings)
src/lib/forms/settings/read-draft-settings.test.ts — Tests for readDraftSettings
src/lib/forms/settings/read-draft-settings.ts — The draft settings (Oakcloud parseFormDraftSettings)
src/lib/forms/settings/read-file-naming-settings.test.ts — Tests for readFileNamingSettings
src/lib/forms/settings/read-file-naming-settings.ts — The uploaded file naming settings (Oakcloud parseFormFileNameSettings)
src/lib/forms/settings/read-form-settings.test.ts — Tests for readFormSettings
src/lib/forms/settings/read-form-settings.ts — The whole settings object of a form, read section by section with each section's own defaults
src/lib/forms/settings/read-i18n-field-translations.test.ts — Tests for readI18nFieldTranslations
src/lib/forms/settings/read-i18n-field-translations.ts — The field translations of one locale (Oakcloud parseI18nFieldTranslations)
src/lib/forms/settings/read-i18n-option-list.ts — The option translations of one field translation (first 500, each read on its own)
src/lib/forms/settings/read-i18n-option.ts — One option translation (Oakcloud normalizeI18nOptionList)
src/lib/forms/settings/read-i18n-settings.test.ts — Tests for readI18nSettings
src/lib/forms/settings/read-i18n-settings.ts — The i18n settings (Oakcloud parseFormI18nSettings)
src/lib/forms/settings/read-i18n-translations.test.ts — Tests for readI18nTranslations
src/lib/forms/settings/read-i18n-translations.ts — The translations of every locale (Oakcloud parseI18nTranslations)
src/lib/forms/settings/read-i18n-ui.ts — The ui text translations of one locale (Oakcloud parseI18nUiTranslations)
src/lib/forms/settings/read-locale-code.test.ts — Tests for readLocaleCode
src/lib/forms/settings/read-locale-code.ts — A locale code in its canonical form (Oakcloud normalizeLocaleCode), so "en-sg" reads as "en-SG"
src/lib/forms/settings/read-notification-settings.test.ts — Tests for readNotificationSettings
src/lib/forms/settings/read-notification-settings.ts — The notification settings (Oakcloud parseFormNotificationSettings)
src/lib/forms/settings/read-respondent-settings.test.ts — Tests reading the respondent name settings
src/lib/forms/settings/read-respondent-settings.ts — reads the chosen name questions (up to five) and any unfinished renaming from form settings
src/lib/forms/settings/read-response-table-settings.test.ts — Tests for readResponseTableSettings
src/lib/forms/settings/read-response-table-settings.ts — Reads the response table settings: summary fields, column order and column widths
src/lib/forms/settings/read-save-and-continue.test.ts — Tests for readSaveAndContinue
src/lib/forms/settings/read-save-and-continue.ts — Whether the form offers "save and finish later"
src/lib/forms/settings/read-template-binding.test.ts — Tests for readTemplateBinding
src/lib/forms/settings/read-template-binding.ts — The template this form was installed from (Oakcloud buildPublicFormSettings and the template service)

## src/lib/forms/validation
src/lib/forms/validation/choice-layout.test.ts — round trip of the choice layout from the builder form to the public read
src/lib/forms/validation/field-validation.ts — The stored validation keys of a form field (FormField.validation), as Oakcloud names them, typed after reading
src/lib/forms/validation/merge-field-validation.test.ts — Tests for mergeFieldValidation
src/lib/forms/validation/merge-field-validation.ts — Applies a patch to a stored validation value, changing only the patched keys (null removes one) and keeping the rest exactly
src/lib/forms/validation/phone-country-codes.ts — The dial codes a phone field can default to (Oakcloud's list) and the Singapore default
src/lib/forms/validation/read-choice-rules.test.ts — Tests for readChoiceRules
src/lib/forms/validation/read-choice-rules.ts — Reads the choice rules of a field: layout, minimum ticks, custom option, options from a repeat section, name check mode
src/lib/forms/validation/read-conditional-offset.test.ts — Tests for readConditionalOffset
src/lib/forms/validation/read-conditional-offset.ts — A date offset that applies only when another field has a given answer, from a stored object
src/lib/forms/validation/read-date-rules.test.ts — Tests for readDateRules
src/lib/forms/validation/read-date-rules.ts — Reads the date rules of a date field: fixed bounds, bounds from another field, day and month offsets
src/lib/forms/validation/read-default-rules.test.ts — Tests for readDefaultRules
src/lib/forms/validation/read-default-rules.ts — Reads the default rules of a field: default text, today switches, phone and time zone defaults
src/lib/forms/validation/read-field-validation.test.ts — Tests for readFieldValidation
src/lib/forms/validation/read-field-validation.ts — Reads a whole FormField.validation value into one flat object with every key set (the default when absent)
src/lib/forms/validation/read-info-rules.test.ts — Tests for readInfoRules
src/lib/forms/validation/read-info-rules.ts — Reads the rules of an info block: layout flags, background, padding and the FAQ switches
src/lib/forms/validation/read-padding-px.test.ts — Tests for readPaddingPx
src/lib/forms/validation/read-padding-px.ts — A padding in pixels from a stored value (Oakcloud's reading), or null outside 0 to 80
src/lib/forms/validation/read-repeat-rules.test.ts — Tests for readRepeatRules
src/lib/forms/validation/read-repeat-rules.ts — Reads the rules of a repeat section: row limits, labels, total line and summary keys
src/lib/forms/validation/read-text-rules.test.ts — Tests for readTextRules
src/lib/forms/validation/read-text-rules.ts — Reads the text rules of a field: length limits, number bounds, formulas and text matches
src/lib/forms/validation/read-tooltip-rules.test.ts — Tests for readTooltipRules
src/lib/forms/validation/read-tooltip-rules.ts — Reads the tooltip rules of a field: switch, mode, background and padding
src/lib/forms/validation/read-upload-rules.test.ts — Tests for readUploadRules
src/lib/forms/validation/read-upload-rules.ts — Reads the upload rules of a file field: size limit, several files, allowed types, file name template
src/lib/forms/validation/timezone-values.ts — The time zones a time field can carry (Oakcloud's list) and the Singapore default

## src/lib/diff
src/lib/diff/diff-types.ts — Types of a compare: DiffPart, DiffBlock, DiffRow
src/lib/diff/diff-list.ts — Shortest edit between two lists (Myers); past its limit, all removed then all added
src/lib/diff/split-words.ts — Text cut into words, spaces and marks
src/lib/diff/diff-words.ts — Words removed and added between two texts
src/lib/diff/word-likeness.ts — How much of two texts is the same, 0 to 1
src/lib/diff/pair-blocks.ts — Which block of the old text became which of the new; a picture or line is never paired with another block
src/lib/diff/diff-blocks.ts — Compares two documents block by block, then word by word inside a changed block
src/lib/diff/diff-html.ts — Compares two stored HTML documents; what every history page calls
src/lib/diff/html-to-blocks.ts — Stored document HTML as a list of blocks to compare
src/lib/diff/html-to-blocks.test.ts — Tests for it
src/lib/diff/word-to-blocks.ts — A Word file's words as a list of blocks to compare: paragraphs, table rows, headers and footers
src/lib/diff/word-to-blocks.test.ts — Tests for it
src/lib/diff/word-paragraph-text.ts — One Word paragraph's words, without tracked deletions
src/lib/diff/detail-change.ts — Type of one setting that differs between two versions
src/lib/diff/diff.invariants.test.ts — Property tests: a compare holds both texts exactly

## src/lib/templates/versions
src/lib/templates/versions/change-of.ts — A DetailChange when two values differ, else nothing
src/lib/templates/versions/describe-section.ts — A section's settings in a line, in the editor's words
src/lib/templates/versions/section-changes.ts — Sections added, removed, renamed, moved or with another rule
src/lib/templates/versions/question-changes.ts — Questions added, removed or given another type
src/lib/templates/versions/word-file-changes.ts — A replaced Word file, in words
src/lib/templates/versions/template-changes.ts — Everything but the wording that differs between two template versions
src/lib/templates/versions/partial-changes.ts — The same for a library section
src/lib/templates/versions/template-changes.test.ts — Tests for templateChanges
src/lib/templates/versions/letter-changes.ts — The change of the font and spacing of the whole text between two versions

## src/lib/templates/switch
src/lib/templates/switch/template-switch-types.ts — The plan the switch dialog shows: kind, presets, automations, runs, report, stops and stamp
src/lib/templates/switch/switch-labels.ts — The words on the button for each kind of switch
src/lib/templates/switch/switch-record-schema.ts — What the version kept at a switch remembers, so going back is exact
src/lib/templates/switch/links-to-move.ts — Which links move when one template takes another's place
src/lib/templates/switch/links-to-move.invariants.test.ts — Property tests: there and back leaves every link where it was; no holder gets a template twice


## src/lib/templates/oak-doc/to-tiptap (Word template to Oakportal template)
src/lib/templates/oak-doc/to-tiptap/add-note.ts — Writes one line of the report, at the place being read
src/lib/templates/oak-doc/to-tiptap/compare-converted-words.ts — Fills the Word template and the converted one with the same made-up answers, once for each way its conditions can go, and compares the words they print, in order
src/lib/templates/oak-doc/to-tiptap/comparison-version.ts — The version of the print comparison, raised when it would find something else; a result of another one is not believed
src/lib/templates/oak-doc/to-tiptap/condition-cases.ts — The sets of answers that make each condition go every way: everything answered, everything blank, and for each field a condition tests, a blank, "No" and each value it is compared with
src/lib/templates/oak-doc/to-tiptap/conversion-report-schema.ts — Shapes of the conversion report and of the details kept on a converted template's first version
src/lib/templates/oak-doc/to-tiptap/convert-condition.ts — A Word condition as a section's setting
src/lib/templates/oak-doc/to-tiptap/convert-oak-doc.invariants.test.ts — Property test on random Word files: no control or word disappears unreported, and both print the same words when nothing is reported missing
src/lib/templates/oak-doc/to-tiptap/convert-oak-doc.test.ts — Tests with made-up Word files: what becomes what, what cannot carry and is reported, and refused files
src/lib/templates/oak-doc/to-tiptap/convert-oak-doc.ts — A Word template as an Oakportal template: its text with fields, sections and lists, and what needs a person's eye
src/lib/templates/oak-doc/to-tiptap/convert-types.ts — Types the converter passes along: scope, blocks, list lines, styles and what one conversion writes down
src/lib/templates/oak-doc/to-tiptap/converted-conditions.invariants.test.ts — Property test: a converted condition decides as Word does for every stored value and blank
src/lib/templates/oak-doc/to-tiptap/converted-key.ts — The key a Word field has in the new template: the same one, so answers and automations still fit
src/lib/templates/oak-doc/to-tiptap/converted-placeholders.test.ts — Tests that questions keep their type and choices, and picked people are asked for
src/lib/templates/oak-doc/to-tiptap/converted-placeholders.ts — The new template's field definitions, with the type and choices each question had in the Word template
src/lib/templates/oak-doc/to-tiptap/cut-text.ts — Text cut to a length with "…", never through a character
src/lib/templates/oak-doc/to-tiptap/describe-condition.ts — A Word condition in words: "Directors' fees has a value"
src/lib/templates/oak-doc/to-tiptap/word-section-note.ts — The words that stand where another Word section could not be read
src/lib/templates/oak-doc/to-tiptap/enter-control.ts — Goes into a control that holds blocks, table rows or cells: what is inside, and what that depends on now
src/lib/templates/oak-doc/to-tiptap/field-block.ts — A field control around whole paragraphs: Word prints the value in the first one and clears the rest, so it is one paragraph with the field in it, set as the first one is
src/lib/templates/oak-doc/to-tiptap/field-token.ts — The {{key}} text a Word field becomes, written down with whatever about it needs a look; null when its name cannot be a key
src/lib/templates/oak-doc/to-tiptap/group-sections.ts — The blocks as sections: a new one wherever the condition, the list or the page changes
src/lib/templates/oak-doc/to-tiptap/is-slot-tag.ts — True for a control that stands for a whole list: the numbered resolutions, or an agreement's services, fees or companies
src/lib/templates/oak-doc/to-tiptap/is-structure-tag.ts — True for a Word control that is not a field: a condition, a repeating section, a library section, a signature marker or no tag at all
src/lib/templates/oak-doc/to-tiptap/is-blanked-person-field.ts — Whether such a detail prints nothing in Word: only for directors, shareholders, contacts and officers
src/lib/templates/oak-doc/to-tiptap/is-unknown-person-field.ts — Whether a field about a listed person is a detail Oakportal has not
src/lib/templates/oak-doc/to-tiptap/is-word-on.ts — Whether a Word on/off property (w:b, w:caps, w:pageBreakBefore) is on: there, and not set to "0", "false" or "none"
src/lib/templates/oak-doc/to-tiptap/list-form-of.ts — How Word writes the numbers of a list, as Oakportal does: (a), i., 1); null for one with other words or another number in it
src/lib/templates/oak-doc/to-tiptap/list-nodes.ts — Blocks as the editor's nodes, with neighbouring list lines gathered into lists, one inside another by depth
src/lib/templates/oak-doc/to-tiptap/list-ref-of.ts — The automatic list a Word paragraph is in, with the number Word gives it (it counts on through text between the items), or null
src/lib/templates/oak-doc/to-tiptap/mark-place.ts — Where the bullet or number of a list line stands and where its words begin
src/lib/templates/oak-doc/to-tiptap/mark-place.test.ts — Tests and a property test of where numbers and their words stand, and how far apart usual tab stops are
src/lib/templates/oak-doc/to-tiptap/meeting-of.ts — What a Word paragraph does where it meets another, for one whose neighbours only the printing tells
src/lib/templates/oak-doc/to-tiptap/name-of-blocks.ts — A name for a section made of these blocks: its first heading, or its first words, with each field by its label
src/lib/templates/oak-doc/to-tiptap/nearest-person-field.ts — The detail Oakportal has of a listed person whose name is nearest to that of an unknown one, for the report
src/lib/templates/oak-doc/to-tiptap/person-fields.test.ts — Tests that a detail Oakportal has not of a listed person is left out and reported with the nearest one
src/lib/templates/oak-doc/to-tiptap/neighbour-key.ts — What two paragraphs must have in common for Word to draw their lines as one block
src/lib/templates/oak-doc/to-tiptap/note-word-part.ts — Says in the report what the editor cannot hold of a Word element that is not plain text
src/lib/templates/oak-doc/to-tiptap/open-meetings.ts — The paragraphs at the edges of sections that would look different beside one neighbour than beside another
src/lib/templates/oak-doc/to-tiptap/person-field-base.ts — For a field about one picked person: the start of its key ("secretary") and which of the company's people may be picked (none means any)
src/lib/templates/oak-doc/to-tiptap/place-of.ts — Where something is, by the words that stand there: Near “The directors resolved…”
src/lib/templates/oak-doc/to-tiptap/plain-words.ts — The words of a printed text for comparing: bullets are left out (the list draws them now), a blank field reads the same in both, and capitals are the same letters, since every field that loses its capitals is in the report by itself
src/lib/templates/oak-doc/to-tiptap/prepare-word-copy.ts — A copy of the Word file for comparing words, never kept: without its headers and footers, with {{tag}} as the sample text of every field (so a blank reads the same in both documents), and with the agreement's slots as the blank fields the converter leaves for them
src/lib/templates/oak-doc/to-tiptap/print-converted-words.ts — The text the converted template prints for these values, by the same rules and renderer that print a document
src/lib/templates/oak-doc/to-tiptap/printed-tab-step.ts — How far apart the usual tab stops are in a Word file without any settings
src/lib/templates/oak-doc/to-tiptap/read-filled-words.ts — The text a filled Word document prints, in order, read straight from its XML
src/lib/templates/oak-doc/to-tiptap/read-word-links.ts — The web and mail addresses a Word document links to, by relationship id
src/lib/templates/oak-doc/to-tiptap/read-word-numbering.ts — The automatic lists of a Word file by number: how each depth is written ("decimal", "bullet") and where it starts
src/lib/templates/oak-doc/to-tiptap/read-word-styles.ts — The styles of a Word file by id, each with what it takes from the style it is based on: whether it is a heading (the editor has three levels), its bold, italic, underline and capitals, and its list
src/lib/templates/oak-doc/to-tiptap/repeat-of-tag.ts — What a Word repeating section becomes: a repeated section, or for officers of named posts ("repeat.officers.secretary") one person who is asked for ("secretary")
src/lib/templates/oak-doc/to-tiptap/run-marks.ts — The marks a run has: those of its style, then what its own properties switch on or off
src/lib/templates/oak-doc/to-tiptap/same-condition.ts — True when two conditions always decide the same, because they are the same test (or there is none)
src/lib/templates/oak-doc/to-tiptap/sample-fill.ts — The made-up answers for one comparison run, for Word and for the converted template
src/lib/templates/oak-doc/to-tiptap/service-model.ts — How the lines of a scope of work are set: as the first paragraph and words of the slot in the Word letter
src/lib/templates/oak-doc/to-tiptap/sign-line.test.ts — Tests which lines to sign on of a Word file keep their own place, and how much room above them counts
src/lib/templates/oak-doc/to-tiptap/sign-line-paragraph.ts — The paragraph a Word signature marker is all of, when it shows a line of underscores or nothing
src/lib/templates/oak-doc/to-tiptap/signature-place.ts — Where the line to sign on stands in the Word file, for the signature block made of it
src/lib/templates/oak-doc/to-tiptap/slot-blocks.ts — The numbered resolutions as a section repeated for each resolution (heading and wording), and an engagement letter's services, fees or companies as a field on its own line that holds their place
src/lib/templates/oak-doc/to-tiptap/space-beside.ts — The space above and under a Word paragraph between the two next to it
src/lib/templates/oak-doc/to-tiptap/table-rows.ts — Rows as the editor's, with cells that reach across columns or down rows
src/lib/templates/oak-doc/to-tiptap/text-number.ts — A whole number for a text, always the same for the same one
src/lib/templates/oak-doc/to-tiptap/word-blocks.ts — The blocks of a Word document, cell or control, in order, each with the condition and the list it depends on
src/lib/templates/oak-doc/to-tiptap/word-cell.ts — One Word table cell. field: the field control around the whole cell, whose value is then the cell's text
src/lib/templates/oak-doc/to-tiptap/word-inline.ts — The text, fields, links and breaks inside a Word paragraph as editor text
src/lib/templates/oak-doc/to-tiptap/word-numbers.test.ts — Tests Word's own numbers, hidden fields, untested conditions and the report's sentences
src/lib/templates/oak-doc/to-tiptap/word-paragraph.ts — One Word paragraph as a paragraph, heading or list line
src/lib/templates/oak-doc/to-tiptap/word-table.ts — One Word table
src/lib/templates/oak-doc/to-tiptap/agreement-block.ts — An engagement letter's services, fees or companies as one block with the Word layout, or the standard one when that does not fit
src/lib/templates/oak-doc/to-tiptap/agreement-layout-context.ts — The converter while it reads the layout inside an agreement slot: its fields become places, its notes are kept apart
src/lib/templates/oak-doc/to-tiptap/agreement-letter.test.ts — Tests converting an engagement letter: nothing missing, same words, layouts that do not fit, signature markers
src/lib/templates/oak-doc/to-tiptap/compare-converted-words.test.ts — Tests that lost capitals and changed date forms count as other words
src/lib/templates/oak-doc/to-tiptap/converted-looks.invariants.test.ts — Any looks of a Word file stay the same through saving, printing and reading back
src/lib/templates/oak-doc/to-tiptap/converter-version.ts — The converter's version number: reports of an older one can no longer be relied on
src/lib/templates/oak-doc/to-tiptap/conversion-check.ts — What a person has done with a converted template, from its versions: nothing, saved its text, or said that it is corrected
src/lib/templates/oak-doc/to-tiptap/conversion-check.invariants.test.ts — Property test: a version put back is again what it was then, and a closed one stays closed after any other change
src/lib/templates/oak-doc/to-tiptap/date-pattern-code.ts — A date pattern of a Word file as a code for the report: its day, month and year parts and signs, with an x for every other letter, so that no wording gets in
src/lib/templates/oak-doc/to-tiptap/drawn-line.ts — A line of a Word file as one of ours, null for none
src/lib/templates/oak-doc/to-tiptap/drop-signing-space.ts — Takes away the blank lines right before a signature block, which has its own room to sign
src/lib/templates/oak-doc/to-tiptap/fee-layout.ts — The fee layout of a Word fee slot as table rows, each with what it repeats for
src/lib/templates/oak-doc/to-tiptap/fit-paragraph-look.ts — A look within what Oakportal can store
src/lib/templates/oak-doc/to-tiptap/is-marker-text.ts — True for what a signature marker shows only to be seen in Word
src/lib/templates/oak-doc/to-tiptap/is-same-print.ts — Whether the two prints were compared and are the same in every case that was tried
src/lib/templates/oak-doc/to-tiptap/is-shaded.ts — Whether a shading of Word (w:shd) puts a colour or a pattern behind something
src/lib/templates/oak-doc/to-tiptap/is-spare-line.ts — Whether a block is only room between others: an empty paragraph with no line drawn over or under it
src/lib/templates/oak-doc/to-tiptap/join-looks.ts — The marks of two styles together, where the font and size of the second win
src/lib/templates/oak-doc/to-tiptap/last-look.ts — The font or size among a run's marks, the last one counting, or null
src/lib/templates/oak-doc/to-tiptap/letter-look.ts — The prefixes a run's font and size have among its marks
src/lib/templates/oak-doc/to-tiptap/letter-marks.ts — The text style with the font and size words have in Word; one Oakportal has not becomes the nearest and is reported
src/lib/templates/oak-doc/to-tiptap/list-level-of.ts — The list a Word paragraph names itself or its style names, its depth in it, and how that depth is written (undefined when the file does not say)
src/lib/templates/oak-doc/to-tiptap/list-mark-of.ts — Our bullet for one of Word's, or null for one we have not
src/lib/templates/oak-doc/to-tiptap/most-used.ts — The value with the most weight, the first when two are equal
src/lib/templates/oak-doc/to-tiptap/note-missing-fonts.ts — Reports each font of the new template whose files are not on this server, and what prints instead
src/lib/templates/oak-doc/to-tiptap/note-plain-looks.ts — Reports looks of words Oakportal does not have, such as a double underline or letters set apart
src/lib/templates/oak-doc/to-tiptap/note-shading.ts — Says in the report that the colour behind some text or a cell (w:shd) is gone
src/lib/templates/oak-doc/to-tiptap/note-tab.ts — Says that a tab of the Word file does not bring the words after it where Word does, and which kind of tab it is
src/lib/templates/oak-doc/to-tiptap/note-table-parts.ts — Says in the report what a Word table has that Oakportal's have not: rows of an exact height, turned text, lines across a cell, room between cells, a place of its own on the page
src/lib/templates/oak-doc/to-tiptap/paragraph-line-height.ts — The height of the lines of one paragraph where it is not what the page gives it anyway, or null
src/lib/templates/oak-doc/to-tiptap/paragraph-lines.ts — The lines over and under one paragraph, given those before and after it
src/lib/templates/oak-doc/to-tiptap/paragraph-spacing.ts — The spacing one paragraph has in Word, from the file, its table's style, its own style and itself
src/lib/templates/oak-doc/to-tiptap/plain-looks.ts — The looks of words Oakportal does not have, as marks a run carries until they are reported
src/lib/templates/oak-doc/to-tiptap/print-comparison-schema.ts — What a print comparison says, in counts and fixed words: for each set of answers the pages, the shift and which kinds of line differ how
src/lib/templates/oak-doc/to-tiptap/read-word-capitals.ts — Whether a run of a Word file prints in capitals, read apart from the converter so that lost ones are seen
src/lib/templates/oak-doc/to-tiptap/read-word-compat.ts — How a Word file is to be laid out, from its settings: added spaces, table places and justified lines
src/lib/templates/oak-doc/to-tiptap/read-word-defaults.ts — The font, size and spacing a Word file gives text before any style, and its theme fonts
src/lib/templates/oak-doc/to-tiptap/read-word-edge.ts — Reads a line Word draws: its kind, width, gap and colour
src/lib/templates/oak-doc/to-tiptap/read-word-table-styles.ts — What each table style of a Word file says, and which rows and columns it sets apart
src/lib/templates/oak-doc/to-tiptap/resolution-line.ts — One line of the numbered resolutions, set as filling the Word file sets it (resolution-paragraph.ts): in the look of the slot's first paragraph and first words; the subject and the heading in bold, the heading without the slot's indent; and a blank line in the wording starts a new paragraph
src/lib/templates/oak-doc/to-tiptap/row-cells.ts — The cells of one Word table row, also those inside a control
src/lib/templates/oak-doc/to-tiptap/section-neighbours.ts — The first and last paragraph of each section and those that can stand right before and after it, as sections come, go and repeat
src/lib/templates/oak-doc/to-tiptap/sets-apart.ts — Whether the style of a table sets any of its rows, columns or cells apart that this table asks for
src/lib/templates/oak-doc/to-tiptap/settle-letter.ts — Gives the new template the font and size most of its words have; only words that differ keep a mark
src/lib/templates/oak-doc/to-tiptap/settle-list.ts — The place a list has in Word, from its first line; one Oakportal cannot place is reported
src/lib/templates/oak-doc/to-tiptap/settle-looks.ts — Gives every paragraph and heading the spacing, place, lines and tab stops it has in Word, and every list its place, where they differ from those of the page it is on
src/lib/templates/oak-doc/to-tiptap/settle-spacing.ts — The spacing most paragraphs have, for the whole page; what differs goes in the report
src/lib/templates/oak-doc/to-tiptap/settle-tabs.ts — The tab stops of a paragraph with a tab in it, for its look: those it has in Word, and in a file whose usual stops are not every half inch the usual ones after them too
src/lib/templates/oak-doc/to-tiptap/signature-block.ts — A Word signature marker as a signature block with only the line to sign on
src/lib/templates/oak-doc/to-tiptap/signature-purpose-of.ts — Whose signature a Word signature marker is for, or null
src/lib/templates/oak-doc/to-tiptap/table-columns.ts — How wide the columns of a Word table are, in twentieths of a point: as its grid says, or else its cells, and together as wide as the table says it is
src/lib/templates/oak-doc/to-tiptap/table-looks.ts — Gives each cell the lines, room, width and height it has in Word, and the table its place and width
src/lib/templates/oak-doc/to-tiptap/take-signature-markers.ts — Takes the signature markers out of a line of text, so that each becomes a block under it
src/lib/templates/oak-doc/to-tiptap/typed-bullet.ts — A bullet typed as a letter at the start of a line, with the space after it: the line becomes a line of a bulleted list
src/lib/templates/oak-doc/to-tiptap/without-signatures.ts — The document without its signature blocks, for comparing words
src/lib/templates/oak-doc/to-tiptap/word-align.ts — Word's names for how a paragraph is aligned, as the editor's
src/lib/templates/oak-doc/to-tiptap/word-letter.test.ts — Tests and a property test of the font, size and spacing a Word template keeps, and what is reported
src/lib/templates/oak-doc/to-tiptap/word-line-height.ts — The height of a line of Word as ours
src/lib/templates/oak-doc/to-tiptap/word-page.ts — The paper and page margins of a Word document; what one page setting cannot hold is reported
src/lib/templates/oak-doc/to-tiptap/word-paragraph-look.ts — The spacing, place and lines one paragraph has in Word beside those before and after it
src/lib/templates/oak-doc/to-tiptap/word-spacing.ts — The space around a paragraph and the height of its lines as Word writes them, over what it has already
src/lib/templates/oak-doc/to-tiptap/word-tabs.ts — The tab stops of a Word paragraph, from its styles and itself, and what cleared them
src/lib/templates/oak-doc/to-tiptap/word-text-width.ts — How wide the text of a Word document is between its margins, in twentieths of a point: that of its last section, or of an A4 page with Word's own margins
src/lib/templates/render-value-text.test.ts — Tests: one full stop across marks, values of several lines, and what a repeated section does not ask
src/lib/templates/sections/repeat-item-names.ts — What one entry of a repeated section is called in its fields: {{director.name}} in a section for each director
src/lib/templates/sections/agreement-attrs-schema.ts — The shape of an agreement block's settings: services, fee table or companies, each with its layout
src/lib/templates/sections/oak-section-name.ts — The name of a section in contentJson

## src/lib/live-doc/people
src/lib/live-doc/people/add-person.ts — Adds a person at the end of a list: each repeated section of the list that is used gets a copy for them
src/lib/live-doc/people/copy-owner.ts — Whose copy a section of the document is, and of which repeated section; null for a section that is nobody's copy
src/lib/live-doc/people/add-listed-person.ts — Adds a person to a list an {{#each}} wrote out, with lines like the last person's
src/lib/live-doc/people/asks-same-person.ts — Whether a new value may be another person's name
src/lib/live-doc/people/is-person-line.ts — True for one line of the text: a paragraph, a heading or a table row
src/lib/live-doc/people/line-words.ts — What a line says, whoever of a list it is about
src/lib/live-doc/people/list-owned-nodes.ts — Whom of a list the fields and signature blocks under a node belong to
src/lib/live-doc/people/listed-people.invariants.test.ts — Tests and property tests of people in a written-out list, and of another person typed in one's place
src/lib/live-doc/people/made-line-words.ts — The words of every line as the document was made, to tell which were written on
src/lib/live-doc/people/moved-people-text.ts — Says who left the company, who joined, and who was put into a letter
src/lib/live-doc/people/moved-people-text.test.ts — Tests that sentence
src/lib/live-doc/people/person-sign-key.ts — Who a person is in the keys of their signature lines
src/lib/live-doc/people/replace-person.ts — Makes a listed person somebody else: no ID number, no match by record
src/lib/live-doc/people/joined-listed-people.ts — Who of a written-out list is not yet in a document, paired by whose record each row is
src/lib/live-doc/people/joined-listed-people.test.ts — Tests for joinedListedPeople
src/lib/live-doc/people/read-from.ts — The post or holding a document read somebody from, when their key names another record
src/lib/live-doc/people/records-of-keys.ts — Those records for every key of a document
src/lib/live-doc/people/drop-listed-person.ts — Takes a person out of a list an {{#each}} wrote out, line by line
src/lib/live-doc/people/entry-field.ts — The field {{director.name}} is in one person's copy; null when it is not about the entry
src/lib/live-doc/people/follow-people.ts — The stored document with its people changed as in the edited one, for comparing the rest
src/lib/live-doc/people/people-order.ts — The order of the people of one list, whoever is switched off in their old place
src/lib/live-doc/people/arrange-people.ts — Moves the people of one list, and what was typed for them, to an order
src/lib/live-doc/people/place-people.ts — The same people of a list in another order, each with their words; nothing else changes place
src/lib/live-doc/people/owns-agreement-list.ts — Whether a document has its own signers or representatives in place of its agreement's
src/lib/live-doc/people/in-people-order.ts — The picks of a list in the order somebody gave its people, whoever joined since last
src/lib/live-doc/people/with-people-order.ts — A document before it is made with the order its answers keep
src/lib/live-doc/people/lacks-contact.ts — Whether a representative has neither an email nor a phone number
src/lib/live-doc/people/unreached-people.ts — The representatives with neither email nor phone number, where the text prints these
src/lib/live-doc/people/unreached-people.invariants.test.ts — Regression: each is named as worth a look, and keeps nothing from going
src/lib/live-doc/people/lacks-contact.test.ts — Tests for lacks-contact
src/lib/live-doc/people/is-from-company.ts — Whether an entry of a list was read from the company's record
src/lib/live-doc/people/was-read-anew.ts — Whether an entry is somebody who left and was added again from the contacts
src/lib/live-doc/people/forget-person.ts — Takes an entry out of a list without keeping it as switched off
src/lib/live-doc/people/forget-untouched-people.ts — Takes out whoever is switched off and about whom nobody wrote or answered anything
src/lib/live-doc/people/doubled-people.ts — Who stands twice in a list, by record or by a typed email
src/lib/live-doc/people/doubled-people.test.ts — Tests for doubled-people
src/lib/live-doc/people/doubled-people-needs.ts — The same in words, for what is still open in a document
src/lib/live-doc/people/list-repeat.ts — What a list of a live document repeats for, from its name; null for a list an {{#each}} wrote out
src/lib/live-doc/people/live-list-name.ts — The name liveState.people keeps a repeated section's list under: "repeat.directors", or "repeat.contacts.zz_agents" for the contacts of a section of that name
src/lib/live-doc/people/live-people-print.invariants.test.ts — Property tests: copies print as the template does, and the server accepts any adding and removing
src/lib/live-doc/people/numbered-people.invariants.test.ts — Property test: a numbered heading over words for each person prints once, its cut table stays one, and each person's own answer goes with them
src/lib/live-doc/people/live-people.invariants.test.ts — Property tests: everyone gets their copies in printing order, adding later equals choosing from the start, out and back keeps every edit, one person changes alone, and what is stored is valid
src/lib/live-doc/people/live-person-row.ts — A person of a live document as a printed section reads them ({{director.name}}): the way back from toLivePerson
src/lib/live-doc/people/make-pattern-copy.ts — What a copy of a repeated section says for anybody, for telling what was rewritten
src/lib/live-doc/people/make-person-copy.ts — One person's own copy of a repeated section, from its pattern: a section of its own that no longer repeats, whose fields about the person are tied to them
src/lib/live-doc/people/follow-person-keys.ts — A document with the keys its listed people have now, after they were linked to a contact or parted from one: their words stay theirs
src/lib/live-doc/people/follow-person-keys.test.ts — Property test: nothing written is lost and nobody is listed twice
src/lib/live-doc/people/person-copy-id.ts — The id of one person's copy of a repeated section
src/lib/live-doc/people/person-field-key.ts — A listed person's value by the name a template gives it
src/lib/live-doc/people/person-field-name.ts — The name a person's value is kept under in liveState.people: "name" for {{director.name}}, the whole key for an answer ("item.shares")
src/lib/live-doc/people/person-record-key.ts — The record a person of a list comes from: their key without the count of a second shareholding
src/lib/live-doc/people/put-copy.ts — Puts a person's copy after the section with the given id, in the order of the sections and in the text
src/lib/live-doc/people/remove-person.ts — Takes a person out of a list: their copies leave the text and are kept with their edits, so addPerson brings them back as they were
src/lib/live-doc/people/repeated-sections.ts — The patterns of the repeated sections that print the list, in the order of the document
src/lib/live-doc/people/start-people.ts — Writes out the repeated sections of a document that is being made: one copy for each person, where the template has the section and in the order it prints (listCopies)
src/lib/live-doc/people/to-live-person.ts — A chosen person as the live document keeps them
src/lib/live-doc/people/update-person.ts — Brings one person's details up to the record; what was typed stays
src/lib/live-doc/people/with-pattern-fields.ts — The person with every detail the repeated sections print, blank where the record has none
src/lib/live-doc/people/set-listed-people.ts — The document with exactly these people in a list, in this order; whoever stays keeps what was written in their part
src/lib/live-doc/people/set-listed-people.test.ts — Property test and test of that: order, details of now, and own wording
src/lib/live-doc/people/empty-people-lists.ts — The lists of people a live document prints with nobody in them
src/lib/live-doc/people/follow-parked-copies.ts — Whoever was taken out, with their copies of changed sections and the words written in them
src/lib/live-doc/people/people-list-label.ts — What a list of people of a document is called
src/lib/live-doc/people/same-added-person.ts — Whether somebody added to a list by hand is still found as they were
src/lib/live-doc/people/with-pattern-fields.test.ts — Tests that a blank detail belongs to the record the others came from

## src/lib/pdf
src/lib/pdf/html-to-signable-pdf.ts — Prints a document to PDF and says where each line of its signature blocks stands in it
src/lib/pdf/is-safe-relationship.ts — Whether a relationship of a Word file may stay in the copy LibreOffice gets: web links and the inside parts Word makes
src/lib/pdf/link-sign-marks.ts — Wraps each marked line of a signature block in a link to a made-up address, so that Chrome writes its place into the PDF
src/lib/pdf/read-sign-anchors.ts — Reads the box of each marked line from the links Chrome wrote (link-sign-marks.ts), and returns the PDF without them
src/lib/pdf/sign-anchor-schema.ts — Where a line of a signature block stands in a PDF: its page, from 1, and its box as shares of that page, from the top left corner, as signature boxes are stored
src/lib/pdf/sign-anchors.test.ts — Tests with the real Chrome that signature lines are read from the PDF at their place, move to the next page with the text, and leave no address behind
src/lib/pdf/fonts-in-page.ts — The fonts a printable page asks for: its own, and those of words set in another
src/lib/pdf/own-margins.test.ts — Real PDFs with page margins of their own: the text moves, the letterhead stays, and a tall one is never printed over
src/lib/pdf/page-fonts.test.ts — Tests with the real Chrome that every font is inside the PDF, the letterhead's too, where none is installed
src/lib/pdf/run-on-lines.ts — Runs a function that sets the lines of the text, given as its source, while the text is as wide as it prints
src/lib/pdf/set-justified.ts — Lays the justified lines of a printable page out as Word does
src/lib/pdf/set-tabs.ts — Makes the tabs of a printable page reach their stops, on lines of the width they print with

## src/lib/templates
src/lib/templates/fields/field-extras.ts — What an entry of a question list says beside its name and type: the line under its box, the answer it starts with, that it may stay blank, and that it was made in the text (own-fields/)
src/lib/templates/library/group-share.ts — A numbered section whose words stand under its heading as a part for each person (nodes), as the library keeps it: the heading and the words
src/lib/templates/library/library-section-nodes.ts — A library section as a template or a document takes it, in the pieces it is stored in: a numbered one with a heading that prints for each person is its heading, which prints once, and a part with the link to its wording
src/lib/templates/oak-doc/to-tiptap/cut-repeat-heads.ts — The parts of a Word file with a numbered heading in capitals that stands right over a list of people ("1. APPOINTMENT OF SECRETARY") cut from the text above it, so that the heading and what prints for each person become one…
src/lib/templates/oak-doc/to-tiptap/section-part.ts — A run of blocks of a Word file that becomes one section
src/lib/templates/own-fields/definition-clashes.ts — The fields that come in under a name that is there already for something else
src/lib/templates/own-fields/asked-specs.ts — Everything a text asks for, the first that says what a field is first: also what was only typed, in it or in the library’s sections in it
src/lib/templates/own-fields/item-specs.ts — What a template asks about each person of its lists ("item.shares"), from its question list
src/lib/templates/own-fields/linked-names.ts — The library’s sections a text takes in, and those inside them, by reference name, in the order they stand
src/lib/templates/own-fields/definition-spec.ts — A field made in a text as every box and check takes it
src/lib/templates/own-fields/definitions-problem.ts — Why the fields made in a text cannot be saved, or null
src/lib/templates/own-fields/field-definition-schema.ts — A field somebody made while writing a template or a section, as its text keeps it (doc.attrs.fields), so that it goes wherever the text goes: drafts, versions, copies, Undo
src/lib/templates/own-fields/field-definitions.ts — What each field made by somebody is in this text, by key: as the text itself says, else as the first section of the library in it does
src/lib/templates/own-fields/field-names.ts — What the fields made in a text and in the library's sections it links are called, by key: the text's own name for one counts
src/lib/templates/own-fields/incoming-clashes.ts — What the sections of the library that are about to go into a text ask for under a name that is there already, or in one of them before it, for something else
src/lib/templates/own-fields/item-fields.ts — What a template’s question list says of the fields somebody made that are asked about each person, for a live document to keep: their names, what is asked, and whether they may stay blank
src/lib/templates/own-fields/keep-definitions.ts — The text without the fields it no longer names
src/lib/templates/own-fields/linked-clash.ts — Two sections of the library in one text that ask for different things under one name, as "“Amount” as Number, and as Text", or null
src/lib/templates/own-fields/linked-definitions.ts — The fields of the library's sections a text takes in, and of those inside them, in the order they stand
src/lib/templates/own-fields/new-field-key.ts — The key of a field somebody names in words, which no other field has: "Bank name" gives bank_name, and the next one bank_name_2. Never one that the records, a list of people or an {{#each}} fill in
src/lib/templates/own-fields/own-fields.invariants.test.ts — Property tests: keys never shared, one kind of question everywhere, clashes never mixed, usual answers
src/lib/templates/own-fields/own-kind.ts — What a field made in the text of a template is, from its question list, or null for any other: the Field types card leaves it as it is
src/lib/templates/own-fields/own-section-with-fields.ts — Words that go into a text where they ask for something else under a name that is there: their fields come along, and the one that clashes gets a name and a key of its own, "Amount (Loan)" or "Amount 2"
src/lib/templates/own-fields/read-definitions.ts — The fields made in this text; none for a text from before there were any
src/lib/templates/own-fields/rename-field.ts — The text with another field in the place of this one, in its words, in what a signature says and in the rules of its sections
src/lib/templates/own-fields/same-kind.ts — Whether one answer can stand for both: they ask for the same thing, and what can be chosen is the same
src/lib/templates/own-fields/spec-definition.ts — A field that a text asks for without having made it, as if it was made there: with what is known of it (spec), else what its key says
src/lib/templates/own-fields/specs-now.ts — What is known of a text's fields as it stands in the editor: what is made in it and in the library's sections in it, and for the rest what its published version knew (specs)
src/lib/templates/own-fields/template-fields.ts — The fields a text asks for, as Insert field lists them: those made in it, the others in it, then those of its library
src/lib/templates/own-fields/field-facts.ts — What the card beside a field says: its source, needed or not, how often it is used
src/lib/templates/own-fields/field-uses.ts — In how many places a text prints a field, the library's wording in it too
src/lib/templates/own-fields/field-facts.invariants.test.ts — Property tests of both
src/lib/templates/own-fields/text-field-keys.ts — Every field a text names itself, in its words or in the rule of a section, in order; what the sections of the library in it name is not here
src/lib/templates/own-fields/with-definitions.ts — The question list of a template with the fields made in its text and in the library's sections in it written in, for whoever asks, checks or prints them
src/lib/templates/own-fields/with-usual-values.ts — The answers with the usual one of each field where nobody gave any
src/lib/templates/sections/parts/group-attrs.ts — The settings of a section of the list with its parts (group-parts.ts), as one: the heading's own, and for whom the part under it prints
src/lib/templates/sections/parts/group-parts.ts — Sections as a list shows them: each with its parts after it (head-ids.ts), in the order of the first of each group, which is the section the others belong to
src/lib/templates/sections/parts/head-ids.ts — Which section of the list each section belongs to, by id: itself, or the one whose heading stands above it (partOf)
src/lib/templates/sections/parts/join-numbered-parts.ts — A template in which a numbered section and what stands under its heading are one section of the list, as it should have been stored: the heading prints once, and what is under it for each person
src/lib/templates/sections/parts/keep-old-switches.ts — A template as an older draft needs it: a heading and the words under it that were switched apart, or stand apart, stay two sections and print what they printed
src/lib/templates/sections/parts/part-id-of.ts — The id of the part a section gets when it is parted in its heading and what prints for each person, the same each time
src/lib/templates/sections/parts/keep-parts-together.ts — Ids in this order with each part right after the section it belongs to, whatever stood between them: an order kept from before the two were one section may name them apart
src/lib/templates/sections/parts/leads-on.ts — Whether a section only leads to what comes after it: it is a heading alone, or ends in words such as "the following person:"
src/lib/templates/sections/parts/own-rule.ts — The rule by which a part of a numbered section comes and goes by itself while its heading prints, or null when it only follows the heading
src/lib/templates/sections/parts/section-parts.invariants.test.ts — Property tests: a numbered heading and what stands under it are one section of the list, joined any number of times
src/lib/templates/sections/parts/set-group-attrs.ts — A section of the list with other settings (now, as group-attrs.ts gives them)
src/lib/templates/sections/parts/split-repeated.ts — A numbered section that prints for each person as its heading, which prints once, and a part of it for each of them
src/lib/templates/nested-values.ts — "director.name" and "director.address.full" as nested values, the way a template looks them up
src/lib/templates/hidden-contact-key.ts — The key that stands for every blank contact detail told to somebody who may not read contacts
src/lib/templates/tabs/lay-out-tabs.ts — Makes every tab as wide as it takes to reach the next stop of its paragraph; used by the editor and sent to the printing browser as text
src/lib/templates/tabs/tab-html.ts — The editor's node name for a tab, and the tab on a printed page
src/lib/templates/tabs/tab-page-css.ts — The rule that draws the line under an underlined tab
src/lib/templates/tabs/tab-step.ts — Without a stop of its own a tab goes to the next of these, in points: half an inch, as in Word
src/lib/templates/resolutions/subject-line-key.ts — The field that prints the subject line typed above the first resolution
src/lib/templates/resolutions/subject-line-of.ts — The subject line above the first resolution in the text typed for the resolutions, or undefined when there is none
src/lib/templates/resolutions/resolution-list-schema.ts — The list of resolutions of one document: each from a library section or in own words, on or off, and the subject line
src/lib/templates/resolutions/resolution-clause.ts — Type: a library section as a resolution uses it, or what is wrong with it
src/lib/templates/resolutions/read-resolution-preset.ts — The resolutions a template starts with, from how they are stored (Oakcloud's form too)
src/lib/templates/resolutions/resolutions-from-text.ts — The resolutions of an older "## HEADING" text, as items in own words
src/lib/templates/resolutions/resolutions-text-key.ts — The key under which the text of the resolutions is given
src/lib/templates/resolutions/lost-resolutions.ts — The documents that were given resolutions and have no place for them
src/lib/templates/resolutions/lost-resolutions.test.ts — Tests for which documents lose the resolutions given
src/lib/templates/resolutions/no-resolution-place-text.ts — Why resolutions given for a template without a place stop it, and what to do
src/lib/templates/resolutions/literal-text.ts — Typed text in which nothing is read as a field
src/lib/templates/resolutions/resolutions-to-text.ts — The resolutions as the "## HEADING" text a Word template takes them in
src/lib/templates/resolutions/start-resolutions.ts — The resolutions a document starts with: its own, else the older text, else its template's
src/lib/templates/resolutions/start-resolutions.invariants.test.ts — Property tests: every word typed for the resolutions is in them, and a stored one is never missing in silence
src/lib/templates/resolutions/number-copies.ts — Numbers each further resolution from a section that is in the list already, so that it has questions of its own
src/lib/templates/resolutions/copy-key.ts — The key a question has in a further copy of a section
src/lib/templates/resolutions/copy-clause.ts — A library section as a further copy uses it, with questions of its own
src/lib/templates/resolutions/put-resolution-text.ts — Text of a template with one of its fields written out
src/lib/templates/resolutions/resolution-text-blocks.ts — Own wording of a resolution as paragraphs that look like the template's
src/lib/templates/resolutions/resolution-sections.ts — One resolution as sections of its document
src/lib/templates/resolutions/compose-resolutions.ts — A template with the resolutions of one document written into the place it has for them
src/lib/templates/resolutions/is-resolution-section.ts — Whether a section of a document was made from its list of resolutions
src/lib/templates/resolutions/has-resolution-slot.ts — Whether a template has a section that repeats for resolutions
src/lib/templates/resolutions/takes-subject.ts — Whether a template has a line for the subject of its resolutions
src/lib/templates/resolutions/read-item-resolutions.ts — The resolutions a batch item was started with
src/lib/templates/resolutions/resolutions-under.ts — The section right above the place a template keeps for resolutions
src/lib/templates/margins/describe-margins.ts — Page margins in words, for the history and the settings: "25.4 mm top, 20 mm right, 25.4 mm bottom, 20 mm left"
src/lib/templates/margins/margin-sides.ts — The sides of a page in the order CSS and the history name them
src/lib/templates/margins/margins-in-page.ts — The page margins a printable page was made with, read from its own styles (own-margins-css.ts), or null for the workspace's
src/lib/templates/margins/own-margins-css.ts — The margins of its own as a printed page carries them, after its other styles: a property no browser reads
src/lib/templates/margins/own-margins-of.ts — The page margins a template or live document has of its own, or null: it then has the workspace's
src/lib/templates/margins/own-margins.test.ts — Any page margins stay the same from the template to its page, live document, History and Word file
src/lib/templates/margins/page-attrs.ts — The top-node attributes of a text made from a template or live document: the font and spacing of the whole text and the page margins it has of its own
src/lib/templates/margins/page-margins-schema.ts — The page margins a template can have of its own, in millimetres to a hundredth
src/lib/templates/margins/paper.ts — Type: the page a document prints on, its size, margins and letterhead

## src/lib/templates/agreement
src/lib/templates/agreement/agreement-block-html.ts — What one agreement block prints for an agreement, for the editors, by the renderer that prints the letter
src/lib/templates/agreement/agreement-layout-nodes.ts — The nodes of the layout kept inside an agreement block
src/lib/templates/agreement/agreement-letter.invariants.test.ts — Property test: a converted engagement letter prints the same words and amounts as the Word letter, whatever the agreement
src/lib/templates/agreement/agreement-part-labels.ts — What each block filled from an agreement is called on screen
src/lib/templates/agreement/agreement-tokens.ts — The places in an agreement block's layout that are filled in, their names on screen, and which each kind of fee row can hold
src/lib/templates/agreement/block-wording.ts — The fixed words of an agreement block while somebody edits them; an emptied box keeps its place
src/lib/templates/agreement/agreement-fields.ts — The fields of an agreement that Insert field offers, by their plain names
src/lib/templates/agreement/agreement-prints-when.ts — When what comes from an agreement prints, in words
src/lib/templates/agreement/charge-lines.ts — The lines inside a service's rows that print once per charge
src/lib/templates/agreement/expand-company-lines.ts — The companies an agreement covers, in the template's own lines or as "1. Name (UEN: x)"
src/lib/templates/agreement/expand-fee-table.ts — The fee table of an agreement as an ordinary table, in the template's own layout or the standard one
src/lib/templates/agreement/fill-layout.ts — A copy of a piece of layout with the given places filled in
src/lib/templates/agreement/find-agreement-layout-problem.ts — Why the layout of an agreement block cannot be printed, or null
src/lib/templates/agreement/find-fee-rows-problem.ts — Why these rows cannot be printed as a fee table, or null
src/lib/templates/agreement/is-agreement-repeat.ts — True for a list that is chosen on the agreement: its signers and authorised representatives
src/lib/templates/agreement/is-signing-words.ts — The field of an effective date, and its answer in words, "the date of signing"
src/lib/templates/agreement/say-effective-date.ts — The effective date of a document and who gave it: a person, the agreement, or its day of activation
src/lib/templates/agreement/agreement-person-key.ts — The key of somebody an agreement names: a post of the company or a contact
src/lib/templates/agreement/gone-people-text.ts — Says who an agreement names that is gone, and from where
src/lib/templates/agreement/gone-people-text.test.ts — Names each once, contacts and officers apart
src/lib/templates/agreement/needs-agreement.ts — Whether a template prints anything of a service agreement
src/lib/templates/agreement/scope-stand-in-start.ts — How the marked blank for a scope that cannot print starts
src/lib/templates/agreement/prints-services.ts — Whether text prints the services of an agreement with their scope of work
src/lib/templates/agreement/print-scope-looks.ts — Writes the parts of a date and capitals into the text of a scope of work
src/lib/templates/agreement/print-scope-looks.test.ts — Tests which fields it writes in
src/lib/templates/agreement/is-layout-node.ts — True for a piece of layout that holds only what a table or a list of lines can
src/lib/templates/agreement/layout-text.ts — The words under a node of an agreement block's layout
src/lib/templates/agreement/layout-words.ts — The fixed words of an agreement block's layout, in order, and the block with one of them changed
src/lib/templates/agreement/named-agreement.ts — An agreement whose every value is its own name, for the template editor
src/lib/templates/agreement/render-agreement.ts — Prints an agreement block: its services, fee table or companies, or only its name without an agreement
src/lib/templates/agreement/sample-agreement-people.ts — The made-up signers and authorised representatives in the preview of an engagement letter
src/lib/templates/agreement/sample-agreement.ts — The made-up agreement in the preview of an engagement letter
src/lib/templates/agreement/service-line.ts — One line of a scope of work set as the slot of the Word letter is, with the marks its text has itself
src/lib/templates/agreement/service-nodes.ts — The scopes of work of an agreement as paragraphs set as the slot of the Word letter is
src/lib/templates/agreement/service-sections-html.ts — The services of an agreement with their scope of work, each after the first on a new page
src/lib/templates/agreement/standard-fee-rows.ts — The rows of the standard fee table, as the Word letter has it
src/lib/templates/agreement/tokens-in-layout.ts — The names of the places a piece of layout holds, in order

## src/lib/templates/letter (fonts, sizes and spacing)
src/lib/templates/letter/change-letter-marks.ts — Stored JSON with a change made to the attributes of every text style in it
src/lib/templates/letter/clean-font-family.ts — A style attribute with each font written as Oakportal's own list, or left out when it is none of them
src/lib/templates/letter/describe-page-letter.ts — The font and spacing of a page in words, for the history
src/lib/templates/letter/document-fonts.ts — The fonts a document can be set in, with their bundled files, and the sizes to pick from
src/lib/templates/letter/band-font.ts — The font of the letterhead, on the screen as in the PDF
src/lib/templates/letter/find-letter-problem.ts — Why the fonts, sizes and colours of editor JSON cannot be saved, or null
src/lib/templates/letter/follow-letter.ts — Gives a paragraph, heading or list item the font and size all its words share, so its number and line height follow
src/lib/templates/letter/follow-letter.test.ts — Tests for it
src/lib/templates/letter/font-key-of.ts — The font of the list that a font name or CSS font list means, or null
src/lib/templates/letter/font-size-css.ts — The sizes stored text may have, now and from before there was a list, and a stored size as CSS
src/lib/templates/letter/heading-sizes.ts — The sizes of the three headings for text of a given size
src/lib/templates/letter/is-font-key.ts — Whether a stored value is the key of a font of the list
src/lib/templates/letter/is-letter-mark.ts — Whether a text style holds only a font and size that text can have
src/lib/templates/letter/is-letter-size.ts — Whether a number of points is a size text can have
src/lib/templates/letter/lay-out-justified.ts — Breaks and fills the lines of justified text as Word does; sent to the printing browser as text
src/lib/templates/letter/letter-mark-of.ts — The mark in the head of a printable page that says how its fonts and sizes print, or null
src/lib/templates/letter/letter-meta.ts — Writes that mark, only where it makes a difference
src/lib/templates/letter/letter-rule.ts — How the fonts and sizes of a text print: as chosen ("now"), or as before fonts could be chosen ("kept")
src/lib/templates/letter/letter-vars.ts — The font and spacing of a page as CSS variables for the paper on screen
src/lib/templates/letter/letter.invariants.test.ts — Property tests: any mix of fonts and sizes comes back the same from the page and the Word file, and nothing outside the list gets through
src/lib/templates/letter/list-letter-marks.ts — The attributes of every text style anywhere in stored JSON
src/lib/templates/letter/nearest-font.ts — The font of the list for any font name: itself, or the one most like it
src/lib/templates/letter/nearest-font.test.ts — Tests the nearest font and the nearest size
src/lib/templates/letter/nearest-letter-size.ts — The size nearest to a number of points that text can have
src/lib/templates/letter/old-documents.test.ts — Tests that documents, letterheads and Word files from before fonts stay exactly as they were
src/lib/templates/letter/own-page-letter.ts — A page's font and spacing as stored: null when it is the default
src/lib/templates/letter/page-letter-of.ts — The font and spacing a template or live document has of its own, or null
src/lib/templates/letter/page-letter.ts — The shape of a template's font, size, line height and paragraph spacing, and the default
src/lib/templates/letter/read-letter.ts — Stored JSON as it is to be read: sizes from before fonts that never printed are set aside, not dropped
src/lib/templates/letter/size-in-points.ts — A CSS size in points or pixels as points, or null
src/lib/templates/letter/stamp-letter.ts — A text with the mark that says how its fonts and sizes print, only where it makes a difference
src/lib/templates/letter/text-colours.ts — The colours words can have besides black: the standard ones of Word and that of its links
src/lib/templates/letter/tidy-letter.ts — Stored JSON whose text styles name only what they set

## src/lib/templates/record-fields
src/lib/templates/record-fields/list-uses.ts — The company's lists a template goes through with {{#each}}, and the sections that use them
src/lib/templates/record-fields/record-change-problem.ts — Why a value typed over the record's cannot be used, or null
src/lib/templates/record-fields/record-change-text.ts — What a changed record value prints, in the record's own style
src/lib/templates/record-fields/record-field-type.ts — How a company record field is typed when it may be changed for one batch; null for every other field
src/lib/templates/record-fields/with-record-changes.ts — The company's data with the values changed for one batch put in their place

## src/lib/templates/repeats
src/lib/templates/repeats/doc-people.ts — What a template with repeated sections asks about people: the lists to pick, their names and sections, and the questions for each person
src/lib/templates/repeats/is-person-rule-field.ts — True when a rule per person may test this field: something printed about each entry, or a question answered for each person (item.shares)
src/lib/templates/repeats/list-copies.ts — The parts a document prints, in order: a repeated section once for each person its rule keeps, neighbours of one list person by person
src/lib/templates/repeats/officer-posts.test.ts — The posts a repeated list is for
src/lib/templates/repeats/officer-posts.ts — The posts an officer of a company can hold (the OfficerRole of the records), as a list tag names them: "repeat.officers.secretary+ceo"
src/lib/templates/repeats/person-field-uses.ts — The fields about its own person that a repeated section prints ("director.address", "item.shares"), library sections included
src/lib/templates/repeats/person-fields.ts — What a repeated section can print about each entry of its list, by field, with labels (PERSON_FIELDS)
src/lib/templates/repeats/person-lists.test.ts — Tests the fields about each person against what the server fills in, what a template asks about people, its preview, and a rule per person in words
src/lib/templates/repeats/person-questions-in-doc.ts — What these sections ask about each person of their lists ({{item.shares}} in the text, or in the rule per person), by the list's tag
src/lib/templates/repeats/person-rule-text.ts — A rule per person in words: "companies only", or "only when Role is Managing director"
src/lib/templates/repeats/person-rule.ts — The rule that says for whom a repeated section prints ("if this director is a company"), or null
src/lib/templates/repeats/person-rule-holds.ts — Whether a repeated section prints for one person
src/lib/templates/repeats/assert-person-rules-decided.ts — Refuses a document in which a rule per person asks for a detail that is not known of one of them
src/lib/templates/repeats/assert-person-rules-decided.test.ts — Which rules per person refuse a document, and which are decided
src/lib/templates/repeats/post-label.ts — A post in words: "Managing director", "CEO"
src/lib/templates/repeats/preview-people.ts — The lists the preview of a template prints: the sample company's directors and shareholders, its primary contact in every list of contacts, a sample person where nobody meets a section's rule, and one resolution that shows its two fields, so that no repeated section is missing from the preview
src/lib/templates/repeats/sample-person.ts — A made-up person of a list, named as a sample, who meets the rule of the section
src/lib/templates/repeats/preview-people.invariants.test.ts — Property tests: every section for each person shows somebody in the preview
src/lib/templates/repeats/printed-person-fields.ts — Every field about a person that this document prints, with the person: once for each copy its rules per person let through
src/lib/templates/repeats/read-repeat-rows.ts — The entries a repeated section prints, from the template data: people under the list's tag, resolutions from the text typed for them
src/lib/templates/repeats/repeat-labels.ts — What a section repeats for, in words
src/lib/templates/repeats/repeat-notes.ts — Who the people of each list are, in a line under the choice
src/lib/templates/repeats/repeat-options.ts — "Print it": once, or for each of a list
src/lib/templates/repeats/repeat-list-tag.ts — The list a repeated section prints, by the tag Word templates use for it, or null for a section that does not repeat
src/lib/templates/repeats/repeat-row.ts — One entry of a repeated section's list, as it is printed: its key, which never changes within a document, and its values by field ("director.name")
src/lib/templates/repeats/repeat-text.ts — For whom a section prints, in words: "for each director, companies only"
src/lib/templates/repeats/repeated-printing.invariants.test.ts — Tests and property tests of printing a section for each person: 0, 1 and 12 people, neighbours person by person, rules per person, and a key of its own for every signature line
src/lib/templates/repeats/to-repeat-rows.ts — The people of a list as the rows a repeated section prints, each with a key of its own (a second holding of one person is "key#2")
src/lib/templates/repeats/whole-rule.ts — The rule that says whether the whole section is used, or null

## src/lib/templates/signatures
src/lib/templates/signatures/place-signatures.ts — Whom each signature block of a document is for
src/lib/templates/signatures/render-signature.ts — A signature block: room to sign over a line, then the name, what the person signs as, and a line for the date
src/lib/templates/signatures/signature-lines.ts — The lines of a signature block, the same on paper and in the editors
src/lib/templates/signatures/signature-lines.test.ts — Property test: the editor draws the lines that print
src/lib/templates/signatures/sign-mark.ts — What one line of a printed signature block is for
src/lib/templates/signatures/sign-place.ts — Where a signature block stands: its section ("-" outside one), its person ("-" without one) and which block of theirs it is, counted from 1. A resolution is not a person, so a block in one is for nobody in particular
src/lib/templates/signatures/who-signs.ts — Who is asked to sign a document: whoever has a line to sign on in it. The page, the planner and the sender ask here
src/lib/templates/signatures/name-signatures.ts — Gives each signature block of a made document its id
src/lib/templates/signatures/signs-as.ts — What a new signature block says somebody signs as, by the list of its section
src/lib/templates/signatures/own-post-roles.ts — A signature block for each director says the post each of them holds, not "Director" for all
src/lib/templates/signatures/own-post-roles.invariants.test.ts — Any posts, on the template's paper and in the document, also from a standard clause
src/lib/templates/signatures/count-typed-lines.ts — How many lines of a printed document are typed to sign on ("____")
src/lib/templates/signatures/count-typed-lines.test.ts — Tests the count, with the old and the new seeded resolution
src/lib/templates/signatures/holds-open-sign-line.ts — Whether printed text has a line to sign that no signature field finds by itself
src/lib/templates/signatures/holds-sign-place.ts — Whether a block of a text is or holds a place to sign, typed lines too
src/lib/templates/signatures/holds-open-sign-line.test.ts — Tests a typed line, a block kept as plain text, and what only looks like one
src/lib/templates/signatures/new-signature-id.ts — An id for a signature block added later, never used before
src/lib/templates/signatures/sign-role-text.ts — What a person signs as, in plain words with its fields filled in
src/lib/templates/signatures/signature-place-schema.ts — The place of the line to sign on that a Word template gave a signature block, and the room above and below it
src/lib/templates/signatures/signature-purpose-labels.ts — Whose signature a block of an engagement letter is for, in words
src/lib/templates/old-conversion/date-line-fields.ts — The fields of a line with where they stand in its text
src/lib/templates/old-conversion/date-part-patterns.ts — The pattern each part of a date in words prints ("this X day of X, X")
src/lib/templates/old-conversion/repair-date-parts.ts — Has each part of a date in words print its day, month or year instead of the whole date
src/lib/templates/old-conversion/with-date-pattern.ts — A field with another date pattern
src/lib/templates/old-conversion/repair-resolution-letters.ts — Gives resolutions of an old conversion the letters of their own page
src/lib/templates/old-conversion/repair-old-conversion.ts — Reads a template or draft without the two mistakes of the first conversions from Word
src/lib/templates/old-conversion/repair-old-live.ts — Repairs a whole draft of an old conversion: its text, parked sections, patterns and removed people
src/lib/templates/old-conversion/repair-old-live.test.ts — Tests that parked sections and removed people are repaired with the text
src/lib/templates/old-conversion/repair-old-conversion.invariants.test.ts — Property tests of the repair over the date forms, and that all else stays the same
src/lib/score/signed-score-call.ts — The one signed call to Score: vetted address, no redirects, capped answer, failures as results
src/lib/score/signed-score-call.test.ts — Tests that nothing is sent once the time is over, the address lookup included
src/lib/score/ask-work-state.ts — Asks Score how one job stands (signed GET, 2 seconds in all); null for anything but a plain answer
src/lib/score/ask-work-state.test.ts — Tests: the signature against a value worked out by hand, timeouts, 404, wrong JSON, other words, paths
src/lib/score/score-work-path.ts — The path that answers for one job of a trigger, or null for an unfit address or id
src/lib/score/score-work-state.ts — The four states Score can say, and what is needed to ask about a job
src/lib/score/score-work-text.ts — The words for where a job is up to; without a state, that it was sent and when

## Word sections
src/lib/templates/word-section/find-word-notice.ts — Whether a text is, or holds, one of the notices Oakcloud keeps in place of a Word file
src/lib/templates/word-section/word-notices.ts — The two notices, and a text as their letters alone
src/lib/templates/word-section/word-file-has-notice.ts — Whether a Word file holds a notice, however Word split it, also in its headers, footers, tables and boxes
src/lib/templates/word-section/word-file-has-notice.invariants.test.ts — Property tests: a notice split over any runs is found, ordinary text never is
src/lib/templates/word-section/word-notice-html.ts — That notice, as Oakcloud writes it for a section
src/lib/templates/word-section/read-word-pin.ts — Which Word file an agreement copy from Oakcloud points at: version, checksum and storage key
src/lib/templates/word-section/scope-text-problem.ts — Why a scope text cannot be printed as it is (a notice, blank, a reference or a condition), or null
src/lib/templates/word-section/word-note-reason.ts — What of a converted Word file would be lost in a section, in words, or null
src/lib/templates/word-section/section-holds-text.ts — The sentence for a Word file that holds something a section has no place for
src/lib/templates/word-section/settle-word-section.ts — A converted Word file as the wording of a section or a scope of work, or why it cannot be one
src/lib/templates/word-section/may-take-scope.ts — Whether an agreement may take the wording Setup has now: a draft, or one in effect whose own is lost
src/lib/templates/word-section/scope-age-text.ts — How much later the current wording is than the agreed one, with versions and dates
src/lib/templates/word-section/scope-age-text.test.ts — Tests for that text

## Section library
src/lib/templates/clear/section-links.ts — Tells which of these sections a text prints, by id: named, inside another, a standard resolution, in stored HTML, or pinned in a Word template
src/lib/templates/clear/section-names-in.ts — The names of the sections a text prints, from its editor text or the HTML that stands in for it
src/lib/templates/clear/pinned-section-ids.ts — The sections a Word template has pinned, also inside another pin
src/lib/templates/library/__snapshots__/library-output.test.ts.snap — what the sample library printed before sections had settings; never updated
src/lib/templates/library/find-library-doc-problem.ts — Why the wording of a library section cannot be saved, or null
src/lib/templates/library/heading-once.invariants.test.ts — Property test: the heading of a section prints exactly once by every way it is added
src/lib/templates/library/holds-section-node.ts — True when the JSON holds a block that belongs to one template or document, so the library cannot keep it
src/lib/templates/library/holds-wording.ts — Whether the stored editor text of a section has anything in it
src/lib/templates/library/kind-of-category.ts — The kind of a section from its stored category; one Oakportal does not know is an ordinary section
src/lib/templates/library/first-words.ts — How a wording begins, in a line, with fields by their names
src/lib/templates/library/first-words.test.ts — Tests for how a wording begins
src/lib/templates/library/library-link.ts — The reference name of the library section whose wording a section of a template follows, or null when it has words of its own
src/lib/templates/library/expand-wording.ts — Blocks with the library's wording in the place of its lines
src/lib/templates/library/own-copy-of.ts — A section's blocks with that wording as words of its own, for Make its own copy
src/lib/templates/library/library-output.test.ts — Test: a library without settings prints byte for byte what it printed before there were any
src/lib/templates/library/library-section-node.ts — a section of the library as the section block a template gets
src/lib/templates/library/library-signature.invariants.test.ts — Property test: a signature block in a library section prints and is counted like one in the template
src/lib/templates/library/library.invariants.test.ts — Property test: empty settings, the link back to the library, and which wording can be shared
src/lib/templates/library/new-library-section.ts — What "Add section" keeps: the wording, and a numbered resolution's heading beside it
src/lib/templates/library/new-section-doc.ts — the wording a new section starts with, from the lines typed
src/lib/templates/library/new-section-values.ts — What was typed for a new section
src/lib/templates/library/written-section.ts — A section that is only in one template or document, from what was typed
src/lib/templates/library/written-sections.ts — The pieces of a section written in a template: a numbered one for each person is a heading and its words
src/lib/templates/library/written-sections.test.ts — Tests those pieces
src/lib/templates/library/old-section-text.ts — The words of a section kept only as HTML, for its page to open, or null
src/lib/templates/library/read-section-settings.ts — The settings of a library section as they count, from what is stored (TemplatePartial.settings)
src/lib/templates/library/scope-signature-problem.ts — Why wording with a signature block cannot be a scope of work, or null
src/lib/templates/library/section-kind-options.ts — The kinds to choose from, by the category that is stored
src/lib/templates/library/heading-note.ts — What the settings of a section say about its heading
src/lib/templates/library/heading-note.test.ts — Tests that line, also after a renaming
src/lib/templates/library/section-kinds.ts — The three kinds of a section and the stored category each is kept as
src/lib/templates/library/section-settings-schema.ts — What a section of the library gives a template to start with
src/lib/templates/library/section-settings-to-store.ts — What is stored of a section's settings
src/lib/templates/library/section-share-problem.ts — Why the wording of a section of a template cannot go to the library, or null when it can
src/lib/templates/library/section-start-label.ts — How a section starts in a template, in words
src/lib/templates/library/split-heading.ts — The heading of a numbered section of a template apart from its wording, for the library
src/lib/templates/library/section-add-stop.ts — Why a section of the library cannot go into a template as it is: a Word file, only old text, or a scope of work with a place to sign
src/lib/templates/library/not-addable-text.ts — Which sections cannot be added yet, by name, and what to do about it
src/lib/templates/library/not-addable-text.test.ts — Tests for why a section cannot be added and for its words

## src/lib/templates/clear
src/lib/templates/clear/bin-move-stops.ts — Why some templates and sections cannot go to the recycle bin, in words with links
src/lib/templates/clear/clear-result.ts — What goes and stays when only some are kept; one function for page, server and script
src/lib/templates/clear/clear-result.test.ts — Property test that nothing locked or still printed goes, and the words of what stops a move
src/lib/templates/clear/clear-types.ts — Types of what a clearing is worked out from
src/lib/templates/clear/names-in-short.ts — Up to three names, then "and N more"
src/lib/templates/clear/records-text.ts — "52 templates and 57 sections"
src/lib/templates/gone/gone-templates-text.ts — One sentence on templates that are in the recycle bin, turned off, still empty or gone
src/lib/templates/gone/gone-templates-text.test.ts — Tests for it
src/lib/templates/gone/find-missing-notices.ts — The sections a made document's text says are missing or holds the code of, as it stands there and after which words
src/lib/templates/gone/typed-code-problem.ts — Why an answer that holds a code can't be used, in words
src/lib/templates/gone/typed-code.invariants.test.ts — Property test: it is refused exactly when a paper that prints it could not be finalised
src/lib/templates/gone/missing-section-keys.ts — The sections a text prints, however deep, that are not there
src/lib/templates/gone/missing-sections-text.ts — Why a document cannot be made: which of its sections is missing, and what to do
src/lib/templates/gone/missing-sections.test.ts — Tests for the words and finders of missing sections
src/lib/templates/gone/link-notice.ts — What prints in place of a link to a section that can't be put in there, and how to find it again
src/lib/templates/gone/name-stray-links.ts — A block with that notice in the place of every link among other words
src/lib/templates/gone/stray-links.ts — The links in a template that don't stand on a line of their own, with their section
src/lib/templates/gone/stray-links-problem.ts — Why a template with such a link can't be published, naming the section and where it stands
src/lib/templates/gone/linked-strays.ts — The links that can't print in the sections of the library a text takes in, with the section that holds each
src/lib/templates/gone/stray-within-text.ts — Where such a link stands in the library and how to put it right there
src/lib/templates/gone/without-off-sections.ts — A text without its sections that nobody prints
src/lib/templates/gone/off-links.invariants.test.ts — Property tests: what a link that can't print stops, and what it doesn't
src/lib/templates/gone/link-codes.invariants.test.ts — Property tests: no output ever shows the code of a link
src/lib/templates/gone/restored-text.ts — What came back with a restored template or section, and what could not
src/lib/templates/gone/undone-text.ts — What Restore all brought back, in words

## src/lib/templates/own-sections (old templates as a list of sections)
src/lib/templates/own-sections/turn-into-sections.ts — A template with everything it prints as sections: its old resolutions, then its loose text
src/lib/templates/own-sections/preset-as-sections.ts — The resolutions a template was set to start with, as numbered sections in the place it had for them
src/lib/templates/own-sections/wrap-loose-text.ts — Text outside the sections as sections that are always on
src/lib/templates/own-sections/html-as-section.ts — Text stored only as HTML as one section, or null when a word or picture would be lost
src/lib/templates/own-sections/html-to-block-nodes.ts — Stored HTML as blocks of the template editor
src/lib/templates/own-sections/html-as-section.test.ts — Tests with random HTML that every word is kept or the text is refused
src/lib/templates/own-sections/turn-notes.ts — What the page says about an older template: what became sections, is off, is missing or prints differently
src/lib/templates/own-sections/turn-notes.test.ts — Tests for what is said about an older template, and that there is silence when nothing is to say
src/lib/templates/own-sections/question-settings.ts — The types and labels of the questions that came with those resolutions
src/lib/templates/own-sections/turn-into-sections.invariants.test.ts — Property test: any old resolutions and any text turned into sections print the same paper
