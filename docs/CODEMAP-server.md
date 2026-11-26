# Oakportal code map: server, libraries, database, scripts, tests, config

Part of [CODEMAP.md](CODEMAP.md). Same rule: update in the same change as the code.

## Server services
| File | Purpose |
| --- | --- |
| src/server/auth/change-password.ts | Service: change own password (needs current) |
| src/server/auth/dummy-hash.ts | Dummy hash for constant-time unknown-email sign-in |
| src/server/auth/normalize-email.ts | Lower-cases emails |
| src/server/auth/parse-input.ts | Zod parse that throws ValidationError |
| src/server/auth/password-rules.test.ts | Tests for password rules |
| src/server/auth/password-rules.ts | Password rules (min 12, number, upper, lower, 72 bytes) |
| src/server/auth/request-password-reset.ts | Service: issue reset token and email it |
| src/server/auth/reset-password.ts | Service: set password from token (single use) |
| src/server/auth/reset-ttl.ts | Reset link lifetime (30 min) |
| src/server/auth/schemas.ts | Zod schemas for sign-in, reset, new password |
| src/server/auth/sign-in.ts | Service: verify credentials, create session |
| src/server/auth/sign-out.ts | Service: revoke session by token |
| src/server/auth/zod-field-errors.ts | ZodError to field-message map |

## Libraries
### src/lib/ai
| File | Purpose |
| --- | --- |
| src/lib/ai/ai-connector-config-schema.ts | Zod schema for decrypted AI connector config |
| src/lib/ai/complete-request-schema.ts | Zod schema for complete() options |
| src/lib/ai/complete.ts | Runs one AI completion for a workspace, counts usage |
| src/lib/ai/get-ai-provider.ts | Builds provider from default AI connector |
| src/lib/ai/openrouter-provider.test.ts | Tests for OpenRouter provider |
| src/lib/ai/openrouter-provider.ts | OpenRouter chat completion provider |
| src/lib/ai/openrouter-request.ts | Builds OpenRouter request body |
| src/lib/ai/openrouter-response-schema.ts | Zod schema for OpenRouter response |
| src/lib/ai/types.ts | AI request, result and provider types |

### src/lib/audit
| File | Purpose |
| --- | --- |
| src/lib/audit/audit-actor-type.ts | Ctx actor to audit actor type |
| src/lib/audit/audit-channel.ts | Ctx channel to audit channel |
| src/lib/audit/audit-client.ts | Minimal client type writeAudit needs |
| src/lib/audit/write-audit.ts | Writes an audit entry inside the caller transaction |

### src/lib/auth
| File | Purpose |
| --- | --- |
| src/lib/auth/clear-session-cookie.ts | Deletes session cookie |
| src/lib/auth/create-session.ts | Inserts Session row, returns signed token |
| src/lib/auth/ctx-for-membership.ts | Builds Ctx for a user in an ACTIVE workspace |
| src/lib/auth/hash-password.ts | bcrypt hash |
| src/lib/auth/hash-reset-token.ts | SHA-256 of reset token |
| src/lib/auth/load-session-by-token.ts | Validates token, row, expiry, active user |
| src/lib/auth/read-session.ts | Reads session from request cookie |
| src/lib/auth/require-ctx.ts | Ctx for signed-in person or throws |
| src/lib/auth/revoke-session.ts | Revokes one session |
| src/lib/auth/revoke-user-sessions.ts | Revokes all sessions of a user |
| src/lib/auth/session-client.ts | Client type usable for session writes |
| src/lib/auth/session-cookie.ts | Cookie name and options (op_session) |
| src/lib/auth/session-secret.ts | Reads SESSION_SECRET as key bytes |
| src/lib/auth/session-token.test.ts | Tests for session tokens |
| src/lib/auth/session-token.ts | Signs and verifies session JWT (HS256) |
| src/lib/auth/session-ttl.ts | Session lifetime (12 h) |
| src/lib/auth/set-session-cookie.ts | Sets session cookie |
| src/lib/auth/verify-password.ts | bcrypt compare |

### src/lib/crypto
| File | Purpose |
| --- | --- |
| src/lib/crypto/cipher-format.ts | Cipher constants (v1, aes-256-gcm) |
| src/lib/crypto/crypto.test.ts | Tests for encrypt/decrypt |
| src/lib/crypto/decrypt-text.ts | AES-256-GCM decrypt |
| src/lib/crypto/encryption-key.ts | Reads ENCRYPTION_KEY |
| src/lib/crypto/encrypt-text.ts | AES-256-GCM encrypt |

### src/lib/ctx
| File | Purpose |
| --- | --- |
| src/lib/ctx/types.ts | Ctx type (workspace, actor, role, channel) |

### src/lib/db
| File | Purpose |
| --- | --- |
| src/lib/db/business-models.ts | Models scoped by workspace |
| src/lib/db/check-write-data.ts | Blocks moving rows to another workspace |
| src/lib/db/client.ts | Raw Prisma client (pg adapter) |
| src/lib/db/is-business-model.ts | Type guard for business models |
| src/lib/db/is-record.ts | Plain-object type guard |
| src/lib/db/scope-create-data.ts | Adds workspaceId to create data |
| src/lib/db/scoped.ts | getScopedDb(ctx): workspace-scoped client extension |
| src/lib/db/scope-operation.ts | Per-operation scoping, default deny |
| src/lib/db/scope-where.ts | Adds workspaceId to where |

### src/lib/ids
| File | Purpose |
| --- | --- |
| src/lib/ids/new-id.ts | cuid-style id generator |

### src/lib/jobs
| File | Purpose |
| --- | --- |
| src/lib/jobs/registry.ts | Registers jobs with validated cron |
| src/lib/jobs/run-job.ts | Runs a job once, records JobRun |
| src/lib/jobs/start-scheduler.ts | node-cron scheduler (SCHEDULER_ENABLED) |
| src/lib/jobs/types.ts | Job handler and definition types |

### src/lib/log
| File | Purpose |
| --- | --- |
| src/lib/log/error-message.ts | Text for any thrown value |
| src/lib/log/levels.ts | Log levels and LOG_LEVEL parsing |
| src/lib/log/logger.ts | JSON-line logger with redaction |
| src/lib/log/redact.test.ts | Tests for redaction |
| src/lib/log/redact.ts | Redacts sensitive keys in log data |

### src/lib/mail
| File | Purpose |
| --- | --- |
| src/lib/mail/build-eml.ts | Builds .eml text for outbox |
| src/lib/mail/load-smtp-settings.ts | Loads and decrypts SMTP connector |
| src/lib/mail/mail-mode.ts | MAIL_MODE (outbox or smtp) |
| src/lib/mail/mail-schema.ts | Zod schema for a mail message |
| src/lib/mail/record-outbox.ts | Inserts OutboxEmail row |
| src/lib/mail/send-mail-smtp.ts | SMTP path: send then record outcome |
| src/lib/mail/send-mail.ts | Single entry point for sending email |
| src/lib/mail/send-via-smtp.ts | Sends through nodemailer |
| src/lib/mail/smtp-config-schema.ts | Zod schema for SMTP connector config |
| src/lib/mail/types.ts | MailMessage type |
| src/lib/mail/write-outbox.ts | Outbox path: row plus storage/outbox file |

### src/lib/permissions
| File | Purpose |
| --- | --- |
| src/lib/permissions/has-permission.ts | Boolean permission check |
| src/lib/permissions/load-role-permissions.ts | Loads role grants once per ctx |
| src/lib/permissions/permission-key.ts | "resource:ACTION" key |
| src/lib/permissions/require-permission.ts | Throws PermissionError when not allowed |
| src/lib/permissions/resources.ts | Permission resource list |
| src/lib/permissions/to-permission-action.ts | Normalises action names |

### src/lib/storage
| File | Purpose |
| --- | --- |
| src/lib/storage/assert-safe-key.ts | Rejects path-escaping keys |
| src/lib/storage/build-storage-key.ts | Builds workspace/yyyy/mm/id-name key |
| src/lib/storage/get-storage-provider.ts | Picks provider (local disk only) |
| src/lib/storage/local-disk-provider.test.ts | Tests for local disk provider |
| src/lib/storage/local-disk-provider.ts | Stores files under STORAGE_PATH |
| src/lib/storage/read-file.ts | Reads stored file with checksum check |
| src/lib/storage/sanitize-file-name.ts | Safe file names |
| src/lib/storage/store-file-schema.ts | Zod schema, 50 MB limit |
| src/lib/storage/store-file.ts | Stores bytes and StoredFile row |
| src/lib/storage/types.ts | StorageProvider interface |

### src/lib/surface
| File | Purpose |
| --- | --- |
| src/lib/surface/path-rules.ts | Pure public/auth path rules for middleware |

### src/lib/time
| File | Purpose |
| --- | --- |
| src/lib/time/format.test.ts | Tests for formatting |
| src/lib/time/format.ts | Singapore date, datetime and SGD formatting |

### src/lib/validation
| File | Purpose |
| --- | --- |
| src/lib/validation/parse-or-throw.ts | Zod parse that throws ValidationError |

### src/lib/verify
| File | Purpose |
| --- | --- |
| src/lib/verify/sample-certificate.ts | Sample certificate data for /verify |

### src/lib/workspace
| File | Purpose |
| --- | --- |
| src/lib/workspace/first-active-ctx.ts | Oldest ACTIVE membership as Ctx |
| src/lib/workspace/list-workspaces-for-user.ts | Workspaces a user belongs to |
| src/lib/workspace/switch-workspace.ts | Moves session to another workspace, audited |
### src/lib (top level)
| File | Purpose |
| --- | --- |
| src/lib/errors.test.ts | Tests for error classes |
| src/lib/errors.ts | AppError family and httpStatusOf() |

## Navigation
| File | Purpose |
| --- | --- |
| src/lib/nav/normalize-path.ts | Strips query, hash, trailing slash |
| src/lib/nav/page-for-path.ts | Finds page by path (most literal match) |
| src/lib/nav/pages-in-section.ts | Pages of a section, hidden optional |
| src/lib/nav/pages.ts | PAGES: every route with section, parent, badge |
| src/lib/nav/routes.test.ts | Tests for nav map |
| src/lib/nav/routes.ts | Barrel for nav modules |
| src/lib/nav/section-of-path.ts | Section for a path |
| src/lib/nav/sections.ts | SECTIONS list |
| src/lib/nav/setup-groups.ts | Setup groups with their pages |
| src/lib/nav/types.ts | NavSection, NavPage, group types |

## Middleware
| File | Purpose |
| --- | --- |
| src/middleware.test.ts | Tests for middleware |
| src/middleware.ts | Surface rules: public 404s, staff redirect to /login |

## Database
| File | Purpose |
| --- | --- |
| prisma.config.ts | Prisma 7 config: schema path, migrations path, seed command, DATABASE_URL |
| prisma/migrations/ | One folder per migration plus migration_lock.toml (contents not listed) |
| prisma/schema.prisma | Single Prisma schema (users, workspaces, roles, audit, jobs, mail, storage, connectors) |
| prisma/seed-data/client.ts | Seed-only Prisma client |
| prisma/seed-data/counts.ts | Counts seeded rows |
| prisma/seed-data/env.ts | requireEnv() |
| prisma/seed-data/guard.ts | Refuses to seed port 5433 |
| prisma/seed-data/permission-resources.ts | Resource list for seeding |
| prisma/seed-data/roles.ts | Roles and permission matrix |
| prisma/seed-data/users.ts | Made-up demo users |
| prisma/seed-data/workspaces.ts | Demo workspaces upsert |
| prisma/seed.ts | Seeds made-up demo data; idempotent |

## Scripts
| File | Purpose |
| --- | --- |
| scripts/check-lines.mjs | Fails if a file exceeds 450 lines of code |
| scripts/check-screens.mjs | Playwright visit of every screen at 1440/768/390 |
| scripts/screen-paths.json | Paths visited by check-screens |

## Tests
Unit tests sit beside their code (*.test.ts, listed in each section above). Integration tests need TEST_DATABASE_URL.

| File | Purpose |
| --- | --- |
| vitest.config.mts | Vitest: node environment, src and tests globs, "@" alias, TZ setup file |
| tests/integration/audit.test.ts | Audit writing tests |
| tests/integration/auth.test.ts | Sign-in, reset, sessions tests |
| tests/integration/helpers/make-membership.ts | Membership factory |
| tests/integration/helpers/make-role.ts | Role factory |
| tests/integration/helpers/make-user.ts | User factory |
| tests/integration/helpers/make-workspace.ts | Workspace factory |
| tests/integration/helpers/person-ctx.ts | Person Ctx builder |
| tests/integration/helpers/unique-suffix.ts | Unique test suffix |
| tests/integration/load-test-env.ts | Points DATABASE_URL at TEST_DATABASE_URL |
| tests/integration/mail-outbox.test.ts | Outbox and SMTP mail tests |
| tests/integration/permissions.test.ts | Permission check tests |
| tests/integration/run-job.test.ts | Job runner tests |
| tests/integration/scoped-db.test.ts | Workspace scoping tests |
| tests/integration/store-file.test.ts | File storage tests |
| tests/integration/support/create-test-workspace.ts | Creates isolated test workspace |
| tests/integration/support/delete-test-workspace.ts | Deletes test workspace data |
| tests/integration/support/test-db.ts | Loads db client against test database |
| tests/setup.ts | Sets TZ to Asia/Singapore |
| tests/output/ | Generated screenshots (check:screens); git-ignored |

## Docs
| File | Purpose |
| --- | --- |
| docs/CHECKS.md | What npm run check and check:screens do |
| docs/CODEMAP.md | This index |
| docs/CONTRACTS.md | Fixed rules every module follows |
| README.md | Project intro, run commands, links |

## Config
| File | Purpose |
| --- | --- |
| package.json | Scripts (dev, build, check, db:*), dependencies, Node 24 |
| prisma.config.ts | See Database |
| next.config.ts | Next.js config (defaults) |
| tsconfig.json | Strict TypeScript, "@" path alias |
| eslint.config.mjs | ESLint: next/core-web-vitals and next/typescript |
| vitest.config.mts | See Tests |
| .env.example | Documented environment keys with placeholder values (copy to .env) |
| src/middleware.ts | See Middleware |
