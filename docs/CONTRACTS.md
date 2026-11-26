# Oakportal contracts

These are fixed. Every module follows them. Change them only by a decision recorded in WORKPLAN.md.

## 1. Layout of the code
- src/app/(staff)/... — staff portal pages (signed-in). src/app/(public)/... — client pages (signing /s/[token], forms /f/[slug], document requests /r/[token], certificate check /verify/[id]). src/app/(auth)/... — sign-in, forgot, reset, change password.
- src/components/ui/<Name>.tsx — shared UI components, one per file. src/components/shell/* — dock, section tabs, top bar, search palette, Ask Score window.
- Styles are split into src/styles/{tokens,base,layout,nav,controls,data,overlays,score,documents,auth,companies,contacts,work}.css, imported by src/styles/index.css. No other global CSS. Pages use components and these classes only; no one-off colours, radii or shadows.
- src/server/<module>/<verb-noun>.ts — one service function per file (for example src/server/companies/create-company.ts). src/server/<module>/schemas.ts — zod schemas for that module.
- src/lib/<area>/... — infrastructure: db, auth, permissions, audit, mail, storage, crypto, ai, jobs, time, log.
- prisma/schema.prisma — single schema file (one owner at a time). prisma/seed.ts — made-up sample data.

## 2. Workspaces (tenancy)
- Every business table has workspaceId (String, indexed) and every query is scoped by it. Never query a business table without a workspace scope.
- Identity tables (User, Session, PasswordResetToken, Membership, RolePermission, Workspace) are global and may be read with the raw db only inside src/lib/auth, src/lib/permissions, src/lib/workspace, src/server/auth and src/lib/audit (audit may only look up a user's name for the actor field). src/lib/jobs/jobs/cleanup-auth.ts may also delete expired identity rows (Session, PasswordResetToken, AuthAttempt) with the raw client.
- Data access goes through scoped helpers: getScopedDb(ctx) returns a Prisma client extension that injects workspaceId into where/create for business models. Raw prisma is only used in src/lib/db and migrations/seed.
- Business models reachable through getScopedDb are listed in src/lib/db/business-models.ts (includes all CRM models: Company, Contact and their child tables, Communication, AcraEntity, AcraSyncState) and all work models (service catalog, deadline rules, client services, cycles, occurrences, task pipelines and tasks). Json columns on them are allow-listed in JSON_FIELDS (scope-operation.ts). Share counts are BigInt.
- The active workspace comes from the signed-in session (user may belong to several workspaces; switching updates the session).

## 3. Request context
- Every service function takes (ctx: Ctx, input) where Ctx = { userId: string; workspaceId: string; roleId: string; actor: "person" | "agent" | "system"; channel: "portal" | "client-link" | "mcp" | "score" | "system"; ip?: string }.
- Server actions / route handlers build ctx from the session with requireCtx(). Services never touch cookies: server actions and route handlers set and clear the session cookie.
- Public client pages build a restricted ctx from the link token (actor "person", channel "client-link").

## 4. Writes: permission + audit
- Every write is a service function that: (1) validates input with zod, (2) calls requirePermission(ctx, resource, action) where action is "read" | "create" | "update" | "delete" | "approve", (3) performs the change inside a transaction, (4) writes an AuditLog row in the same transaction via writeAudit(tx, ctx, { action, resource, resourceId, summary, before?, after? }).
- Agents (actor "agent"/"score") never change client data directly: their writes create a Proposal row; a person with "approve" permission applies it. The audit entry records both: "Drafted by <agent>, approved by <person>".
- Masked data: ID numbers are stored encrypted and returned masked (S••••421D). Revealing calls revealIdNumber(ctx, contactId), which writes a VIEW audit entry.

## 5. Errors and results
- Services throw typed errors from src/lib/errors.ts: NotFoundError, PermissionError, ValidationError, ConflictError. Route handlers/actions map them to HTTP 404/403/422/409 or to form errors.
- Proposals: a write that an agent may only propose returns WriteResult<T> from src/lib/proposals/write-result.ts ({ kind: "done"; value: T } | { kind: "proposed"; proposalId: string }); isProposed() in src/lib/proposals/is-proposed.ts narrows it. New services use this shape. Existing services (tasks, pipelines, client services, deadlines, calendar, catalog, rules) keep their current return shapes (the row, or a proposal row) until a later phase moves them over.

## 6. Staff and public processes
- One codebase, two processes. APP_SURFACE env var: "staff" (default) or "public". The public process serves only (public) routes and /verify; any other path returns 404. It binds to PUBLIC_PORT (forwarded by the user's firewall, HTTPS via the user's certificate). The staff process binds to the local network on PORT (default 3100).
- Never decide the surface from request headers.

## 7. Time, money, ids
- Time zone Asia/Singapore everywhere (TZ set in scripts and tests). Dates displayed as "25 Nov 2026"; datetimes "25 Nov 2026, 11:24". Money in SGD as "S$1,200.00" (integer cents in the database).
- Ids are cuid strings.

## 8. Email, storage, AI, jobs
- Email: sendMail(ctx, msg) in src/lib/mail. MAIL_MODE=outbox (default) writes to the OutboxEmail table and storage/outbox/; MAIL_MODE=smtp uses the SMTP connector settings entered in Setup › Connectors.
- Storage (src/lib/storage): storeFile(ctx, input) in store-file.ts writes the bytes and a StoredFile row; readStoredFile(ctx, fileId) in read-file.ts returns the metadata and bytes. getStorageProvider() in get-storage-provider.ts returns the active StorageProvider (types.ts: id, put, get, remove, exists); the LocalDiskProvider (local-disk-provider.ts) stores under STORAGE_PATH (default ./storage). Helpers: buildStorageKey, assertSafeKey, sanitizeFileName, storeFileSchema. StoredFile table holds metadata. Other providers (S3, OneDrive, Google Drive) are added later behind the same interface.
- AI: complete(ctx, { purpose, messages }) via an AiProvider interface; providers come from Connector rows of type "ai"; OpenRouter first and default.
- Jobs: registerJob(name, cron, handler) in src/lib/jobs; handlers are idempotent; each run writes a JobRun row.
- Connector secrets are encrypted at rest with ENCRYPTION_KEY (AES-256-GCM) via src/lib/crypto.

## 9. UI
- Look, layout and behaviour follow the approved mockup: /home/raven/oaktree/oakportal/prototype-v14/index.html (open it in a browser with #route). Copy token values from its CSS; do not invent new ones.
- Rules from WORKPLAN.md §1.2–1.4 apply: no scrolling inside pages, cards never touch, pills never shrink, wide main column, every screen works at 1440/768/390 px.
