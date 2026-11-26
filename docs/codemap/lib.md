# Libraries and entry files (src/lib, src root)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## src
src/instrumentation.ts — Next.js startup hook: validates the environment once per server start

## src/lib/ai
src/lib/ai/ai-connector-config-schema.ts — Zod schema for decrypted AI connector config
src/lib/ai/complete-request-schema.ts — Zod schema for complete() options
src/lib/ai/complete.ts — Runs one AI completion for a workspace, counts usage
src/lib/ai/get-ai-provider.ts — Builds provider from default AI connector
src/lib/ai/openrouter-provider.test.ts — Tests for OpenRouter provider
src/lib/ai/openrouter-provider.ts — OpenRouter chat completion provider
src/lib/ai/openrouter-request.ts — Builds OpenRouter request body
src/lib/ai/openrouter-response-schema.ts — Zod schema for OpenRouter response
src/lib/ai/types.ts — AI request, result and provider types

## src/lib/audit
src/lib/audit/audit-actor-type.ts — Ctx actor to audit actor type
src/lib/audit/audit-channel.ts — Ctx channel to audit channel
src/lib/audit/audit-client.ts — Minimal client type writeAudit needs
src/lib/audit/write-audit.ts — Writes an audit entry inside the caller transaction

## src/lib/auth
src/lib/auth/clear-session-cookie.ts — Deletes session cookie
src/lib/auth/cookie-constants.ts — Session cookie names (secure and plain)
src/lib/auth/cookie-secure.test.ts — Tests for the secure-cookie helpers
src/lib/auth/cookie-secure.ts — Barrel re-exporting the cookie name and Secure flag helpers
src/lib/auth/create-session.ts — Inserts Session row, returns signed token
src/lib/auth/ctx-for-membership.ts — Builds Ctx for a user in an ACTIVE workspace
src/lib/auth/hash-password.ts — bcrypt hash
src/lib/auth/hash-reset-token.ts — SHA-256 of reset token
src/lib/auth/is-cookie-secure.ts — Whether the session cookie should use the Secure flag
src/lib/auth/load-session-by-token.ts — Validates token, row, expiry, active user

## src/lib/auth/rate-limit
src/lib/auth/rate-limit/account-digest.ts — Hashes an email so attempt rows never hold plain addresses
src/lib/auth/rate-limit/check-rate-limit.ts — Read-only check of rate-limit keys, returns retry time when blocked
src/lib/auth/rate-limit/count-recent-attempts.ts — Counts attempts under a key inside a time window
src/lib/auth/rate-limit/limits.ts — Rate-limit rules for sign-in and password reset
src/lib/auth/rate-limit/record-attempt.ts — Records one attempt under a key
src/lib/auth/rate-limit/reset-key.ts — Rate-limit key for password-reset requests per account
src/lib/auth/rate-limit/sign-in-key.ts — Rate-limit key for sign-in attempts per account

## src/lib/auth
src/lib/auth/read-session.ts — Reads session from request cookie
src/lib/auth/require-ctx.ts — Ctx for signed-in person or throws
src/lib/auth/revoke-session.ts — Revokes one session
src/lib/auth/revoke-user-sessions.ts — Revokes all sessions of a user
src/lib/auth/session-client.ts — Client type usable for session writes
src/lib/auth/session-cookie-name.ts — Picks the session cookie name for the current environment
src/lib/auth/session-cookie.ts — Cookie name and options (op_session)
src/lib/auth/session-secret.ts — Reads SESSION_SECRET as key bytes
src/lib/auth/session-token.test.ts — Tests for session tokens
src/lib/auth/session-token.ts — Signs and verifies session JWT (HS256)
src/lib/auth/session-ttl.ts — Session lifetime (12 h)
src/lib/auth/set-session-cookie.ts — Sets session cookie
src/lib/auth/sign-session-token.ts — Signs a session JWT carrying the session row id
src/lib/auth/verify-password.ts — bcrypt compare
src/lib/auth/verify-session-token.ts — Verifies a session JWT and returns the session id or null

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
src/lib/crypto/id-number/normalize-id-number.test.ts — Tests for ID number normalizing
src/lib/crypto/id-number/normalize-id-number.ts — Upper-cases and strips spaces and dashes from an ID number

## src/lib/ctx
src/lib/ctx/client-link-ctx.ts — Builds the Ctx for a public client link page
src/lib/ctx/system-ctx.ts — Builds the Ctx for background jobs
src/lib/ctx/types.ts — Ctx type (workspace, actor, role, channel)

## src/lib/db
src/lib/db/allowed-ports.ts — Database ports allowed by OAKPORTAL_DB_PORTS
src/lib/db/assert-no-nested-writes.test.ts — Tests for the nested-write guard
src/lib/db/assert-no-nested-writes.ts — Rejects nested relation writes in create or update data
src/lib/db/assert-oakportal-db.test.ts — Tests for the Oakcloud database guard
src/lib/db/assert-oakportal-db.ts — Refuses connection strings that could reach Oakcloud's database
src/lib/db/assert-safe-query-args.test.ts — Tests for the include/select guard
src/lib/db/assert-safe-query-args.ts — Rejects include or select of relations that are not allowed
src/lib/db/business-models.ts — Models scoped by workspace (CRM and work models)
src/lib/db/check-nested.ts — Applies the nested-write guard with the known Json fields
src/lib/db/check-write-data.ts — Blocks moving rows to another workspace
src/lib/db/client.ts — Raw Prisma client (pg adapter)
src/lib/db/database-name.ts — Extracts the database name from a URL path
src/lib/db/db-port-constants.ts — Port constants (Oakcloud, default Postgres, allowed default)
src/lib/db/has-nested-write-key.ts — Detects Prisma nested write operators in a value
src/lib/db/is-business-model.ts — Type guard for business models
src/lib/db/is-record.ts — Plain-object type guard
src/lib/db/nested-write-keys.ts — List of Prisma nested write operator names
src/lib/db/reject-relation.ts — Throws a validation error for a disallowed relation
src/lib/db/scope-create-data.ts — Adds workspaceId to create data
src/lib/db/scope-operation-constants.ts — Prisma operation name lists used by the scoped client
src/lib/db/scope-operation.ts — Per-operation scoping, default deny
src/lib/db/scope-where.ts — Adds workspaceId to where
src/lib/db/scoped-types.ts — Input type helpers that omit the workspace id
src/lib/db/scoped.ts — getScopedDb(ctx): workspace-scoped client extension

## src/lib/env
src/lib/env/validate-env.test.ts — Tests for environment validation
src/lib/env/validate-env.ts — Validates required environment variables with zod at startup

## src/lib
src/lib/errors.test.ts — Tests for error classes
src/lib/errors.ts — AppError family and httpStatusOf()

## src/lib/http
src/lib/http/client-ip.ts — Client IP from x-forwarded-for or x-real-ip

## src/lib/ids
src/lib/ids/new-id.ts — cuid-style id generator

## src/lib/jobs
src/lib/jobs/child-logger.ts — Logger for a job run that adds the run's base fields
src/lib/jobs/get-job.ts — Looks up a registered job by name
src/lib/jobs/get-registered-jobs.ts — Lists all registered jobs
src/lib/jobs/job-store.ts — In-memory job registry map

## src/lib/jobs/jobs
src/lib/jobs/jobs/cleanup-auth.ts — Job: deletes expired sessions, reset tokens and old attempt rows

## src/lib/jobs
src/lib/jobs/register-core-jobs.ts — Registers the built-in jobs (safe to call twice)
src/lib/jobs/register-job.ts — Adds a job to the registry after validating its cron expression (a different cron replaces the job with a warning)
src/lib/jobs/registry.ts — Registers jobs with validated cron
src/lib/jobs/run-job.ts — Runs a job once, records JobRun
src/lib/jobs/skipped.ts — Builds a "skipped" job outcome
src/lib/jobs/start-scheduler.ts — node-cron scheduler (SCHEDULER_ENABLED)
src/lib/jobs/sweep-stale-runs.ts — Marks old RUNNING job rows as FAILED after a restart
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

## src/lib/mail
src/lib/mail/build-eml.ts — Builds .eml text for outbox
src/lib/mail/load-smtp-settings.ts — Loads and decrypts SMTP connector
src/lib/mail/mail-mode.ts — MAIL_MODE (outbox or smtp)
src/lib/mail/mail-schema.ts — Zod schema for a mail message
src/lib/mail/record-outbox.ts — Inserts OutboxEmail row
src/lib/mail/send-mail-smtp.ts — SMTP path: send then record outcome
src/lib/mail/send-mail.ts — Single entry point for sending email
src/lib/mail/send-via-smtp.ts — Sends through nodemailer
src/lib/mail/smtp-config-schema.ts — Zod schema for SMTP connector config
src/lib/mail/types.ts — MailMessage type
src/lib/mail/write-outbox.ts — Outbox path: row plus storage/outbox file

## src/lib/nav
src/lib/nav/match-score.ts — Scores how well a route pattern matches a path
src/lib/nav/normalize-path.ts — Strips query, hash, trailing slash
src/lib/nav/page-for-path.ts — Finds page by path (most literal match)
src/lib/nav/pages-in-section.ts — Pages of a section, hidden optional
src/lib/nav/pages.ts — PAGES: every route with section, parent, badge (incl. contacts/duplicates)
src/lib/nav/routes.test.ts — Tests for nav map
src/lib/nav/routes.ts — Barrel for nav modules
src/lib/nav/section-of-path.ts — Section for a path
src/lib/nav/sections.ts — SECTIONS list
src/lib/nav/segments.ts — Splits a path into segments
src/lib/nav/setup-groups.ts — Setup groups with their pages
src/lib/nav/types.ts — NavSection, NavPage, group types

## src/lib/permissions
src/lib/permissions/has-permission.ts — Boolean permission check
src/lib/permissions/load-role-permissions.ts — Loads role grants once per ctx
src/lib/permissions/permission-key.ts — "resource:ACTION" key
src/lib/permissions/require-permission.ts — Throws PermissionError when not allowed
src/lib/permissions/resources.ts — Permission resource list
src/lib/permissions/to-permission-action.ts — Normalises action names

## src/lib/storage
src/lib/storage/assert-safe-key.ts — Rejects path-escaping keys
src/lib/storage/build-storage-key.ts — Builds workspace/yyyy/mm/id-name key
src/lib/storage/get-storage-provider.ts — Picks provider (local disk only)
src/lib/storage/local-disk-provider.test.ts — Tests for local disk provider
src/lib/storage/local-disk-provider.ts — Stores files under STORAGE_PATH
src/lib/storage/read-file.ts — Reads stored file with checksum check
src/lib/storage/sanitize-file-name.ts — Safe file names
src/lib/storage/store-file-schema.ts — Zod schema, 50 MB limit
src/lib/storage/store-file.ts — Stores bytes and StoredFile row
src/lib/storage/types.ts — StorageProvider interface

## src/lib/surface
src/lib/surface/assert-staff-surface.test.ts — Tests for the staff-surface guard
src/lib/surface/assert-staff-surface.ts — Throws when staff-only code runs in the public process
src/lib/surface/current-surface.test.ts — Tests for the surface reader
src/lib/surface/current-surface.ts — Reads APP_SURFACE: staff or public
src/lib/surface/is-auth-path.ts — Whether a path is a sign-in, forgot-password or reset-password page
src/lib/surface/is-public-path.ts — Whether the public process serves a path
src/lib/surface/is-server-action-request.test.ts — Tests for server-action request detection
src/lib/surface/is-server-action-request.ts — Detects Next.js server action or RSC requests from headers
src/lib/surface/path-constants.ts — Public path prefixes and auth paths
src/lib/surface/path-rules.ts — Pure public/auth path rules for middleware
src/lib/surface/safe-next-path.ts — Accepts only same-site relative paths for the post-sign-in redirect
src/lib/surface/without-trailing-slash.ts — Removes a trailing slash from a path

## src/lib/time
src/lib/time/days-between.ts — Whole Singapore calendar days between two dates
src/lib/time/format-constants.ts — Time zone, month names and shared date formatter
src/lib/time/format-date-time.ts — Formats a date and time like "25 Nov 2026, 11:24"
src/lib/time/format-date.ts — Formats a date like "25 Nov 2026"
src/lib/time/format-money-cents.ts — Formats integer cents as money, e.g. S$1,200.00
src/lib/time/format-types.ts — Type for Singapore date and time parts
src/lib/time/format.test.ts — Tests for formatting
src/lib/time/format.ts — Singapore date, datetime and SGD formatting
src/lib/time/group-thousands.ts — Adds thousands separators to a number
src/lib/time/pad-2.ts — Pads a number to two digits
src/lib/time/singapore-parts.ts — Calendar and clock fields of a moment in Singapore time

## src/lib/validation
src/lib/validation/parse-or-throw.ts — Zod parse that throws ValidationError

## src/lib/verify
src/lib/verify/sample-certificate.ts — Sample certificate data for /verify

## src/lib/workspace
src/lib/workspace/first-active-ctx.ts — Oldest ACTIVE membership as Ctx
src/lib/workspace/is-workspace-member.ts — True when a user is an active member of the caller's workspace (owner checks in services)
src/lib/workspace/list-workspace-members.ts — Active members of the caller's workspace, sorted by name (owner pickers)
src/lib/workspace/list-workspaces-for-user.ts — Workspaces a user belongs to
src/lib/workspace/load-user-names.ts — Loads display names for user ids who are members of the workspace
src/lib/workspace/switch-workspace.ts — Moves session to another workspace, audited

## src
src/middleware.test.ts — Tests for middleware
src/middleware.ts — See Middleware

## src/lib/labels
src/lib/labels/audit-action-tone.test.ts — Tests for audit-action-tone
src/lib/labels/audit-action-tone.ts — Pill colour for an audit action (shared by company and contact history)
src/lib/labels/audit-channel-label.test.ts — Tests for audit-channel-label
src/lib/labels/audit-channel-label.ts — Readable name for the channel an audit entry came through
src/lib/labels/channel-label.test.ts — Tests for channel-label
src/lib/labels/channel-label.ts — Readable label for a communication channel key
src/lib/labels/direction-label.test.ts — Tests for direction-label
src/lib/labels/direction-label.ts — Readable label for a communication direction key
src/lib/labels/date-text.test.ts — Tests for date-text
src/lib/labels/date-text.ts — Date as "25 Nov 2026", or "Not set" when missing
src/lib/labels/fye-label.test.ts — Tests for fye-label
src/lib/labels/fye-label.ts — Financial year end as "31 Dec", or null when not set
src/lib/labels/humanize-enum.test.ts — Tests for humanize-enum
src/lib/labels/humanize-enum.ts — Turns an enum value into readable text, keeping acronyms upper case
src/lib/labels/risk-label.test.ts — Tests for risk-label
src/lib/labels/risk-label.ts — Readable name for a risk rating
src/lib/labels/risk-text.test.ts — Tests for risk-text
src/lib/labels/risk-text.ts — Text for the risk pill ("High risk", "Not rated")
src/lib/labels/risk-tone.test.ts — Tests for risk-tone
src/lib/labels/risk-tone.ts — Pill colour for a risk rating
src/lib/labels/stage-label.test.ts — Tests for stage-label
src/lib/labels/stage-label.ts — Readable name for a company lifecycle stage
src/lib/labels/stage-tone.test.ts — Tests for stage-tone
src/lib/labels/stage-tone.ts — Pill colour for a company lifecycle stage

## src/lib/url
src/lib/url/first-param.test.ts — Tests for first-param
src/lib/url/first-param.ts — First value of a query parameter that may repeat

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
src/lib/deadlines/normalize-milestone.ts — Parses one stored milestone
src/lib/deadlines/normalize-milestones.ts — Parses every milestone of a version
src/lib/deadlines/occurrence-for-cycle.ts — One occurrence per cycle
src/lib/deadlines/parameter-date.ts — A rule parameter read as a YYYY-MM-DD date
src/lib/deadlines/parse-date-only.ts — Validates a YYYY-MM-DD string as a real Gregorian date and returns its parts
src/lib/deadlines/period-step-months.ts — Months between the starts of consecutive cycles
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
src/lib/deadlines/presets/starter-definitions.ts — Starter drafts seeded for a new workspace

## src/lib/proposals
src/lib/proposals/is-proposed.ts — True when the write was sent for approval instead of being applied
src/lib/proposals/write-result.ts — What a write service returns when it can either apply the change or only propose it (agents never change client data directly)
