# Oakportal contracts

These are fixed. Every module follows them. Change them only by a decision recorded in DECISIONS.md. The plan and the decision log live outside this repository; docs/PROJECT-NOTES.md says where and summarises the decisions that affect code.

## 1. Layout of the code
- src/app/(staff)/... — staff portal pages (signed-in). src/app/(public)/... — client pages (signing /s/[token], forms /f/[publicId], document requests /r/[token], certificate check /verify/[id]). src/app/(auth)/... — sign-in, forgot, reset, change password.
- src/components/ui/<Name>.tsx — shared UI components, one per file. src/components/shell/* — dock, section tabs, top bar, search palette, Ask Score window.
- Styles are split into the .css files in src/styles (tokens, base, layout, nav, controls, data, overlays, cards, filters, forms, toolbar, utilities and one file per area such as companies, work, billing, esigning, vault, intake and home), each imported by src/styles/index.css. src/styles/index.css is the list; a new file is added there.
  No other global CSS.
  Pages use components and these classes only; no one-off colours, radii or shadows.
- src/server/<module>/<verb-noun>.ts — one service function per file (for example src/server/companies/create-company.ts). src/server/<module>/schemas.ts — zod schemas for that module.
- src/lib/<area>/... — infrastructure: db, auth, permissions, audit, mail, storage, crypto, ai, jobs, time, log.
- prisma/schema/*.prisma — the schema, split by area (a multi-file Prisma schema; no file passes 450 lines). prisma/seed.ts — made-up sample data.

## 2. Workspaces (tenancy)
- Every business table has workspaceId (String, indexed) and every query is scoped by it. Never query a business table without a workspace scope.
- Identity tables (User, Session, PasswordResetToken, Membership, RolePermission, Workspace) are global and may be read with the raw db only inside src/lib/auth, src/lib/permissions, src/lib/workspace, src/server/auth, src/server/admin-identity (users, roles, invites: the identity admin screens) and src/lib/audit (audit may only look up a user's name for the actor field). src/lib/jobs/jobs/cleanup-auth.ts may also delete expired identity rows (Session, PasswordResetToken, AuthAttempt) with the raw client.
  Jobs otherwise use getScopedDb(ctx) with a system ctx built in the job (makeSystemCtx with the grants it needs) and pass that ctx to the service (finishEnvelopeCompletion, sendDueSigningReminders, advanceTaskStages and reconcileWorkspaceDeadlines take (ctx, ...)).
  ESLint allows the raw client in jobs only in the files that read install-wide tables: cleanup-auth.ts, workspace-backups.ts (BackupSchedule lookup across workspaces), run-job.ts, sweep-stale-runs.ts, with-advisory-lock.ts and list-job-status.ts (JobRun has no workspaceId). eslint also bans console.* in src (use the logger).
  One business-table exception: src/server/requests/public/resolve-request-by-token.ts reads a ClientRequest by token hash with the raw client (a public link carries no workspace); it returns only the workspace id and request id, and eslint.config.mjs allows the raw client in that one file.
  One more raw read: src/server/mcp/auth/resolve-agent-token.ts looks up an AgentToken by token hash (the MCP endpoint carries no session, so no workspace yet); eslint.config.mjs allows the raw client in that one file, and it returns only the token row that authenticateAgent then checks.
  Likewise the public signing page resolves an EsigningEnvelopeRecipient by accessTokenHash, and the public certificate check (/verify/[id]) resolves an EsigningEnvelope by certificateId, each with the raw client in one sanctioned file (a public link carries no workspace); each returns only ids and the workspace id.
- Data access goes through scoped helpers: getScopedDb(ctx) returns a Prisma client extension that injects workspaceId into where/create for business models.
  The raw client (src/lib/db/client) may be imported only by the files and folders in the no-restricted-imports override of eslint.config.mjs, which is the single source of truth for that list;
  `node scripts/list-raw-client-files.mjs` prints it.
  Every other file uses getScopedDb(ctx).
- Business models reachable through getScopedDb are listed in src/lib/db/business-models.ts (includes all CRM models: Company, Contact and their child tables, Communication, AcraEntity, AcraSyncState) and all work models (service catalog, deadline rules, client services, cycles, occurrences, task pipelines and tasks).
  Json columns on them are allow-listed in JSON_FIELDS (scope-operation.ts).
  Share counts are BigInt.
- Membership.status (MembershipStatus ACTIVE or SUSPENDED) suspends a person in one workspace only: requireCtx (through ctxForMembership), the workspace switcher, sign-in's first workspace and the member pickers refuse a SUSPENDED membership, and their sessions in that workspace end.
  The account (User.status) stays ACTIVE, so their other workspaces are untouched;
  User.status DISABLED is kept only for accounts disabled before this existed.
  A suspended Admin does not count towards the last-Admin rule.
- Workspace holds the firm details documents show: name, firmAddress and firmUen (placeholders firm.name, firm.address, firm.uen).
  They are identity data, written only through src/lib/workspace/write-workspace-name.ts and write-workspace-firm.ts (raw client, audited in the same transaction).
  When the letterhead is enabled and has no header image, the logo (WorkspaceLetterhead.logoFileId) is the header image.
- SystemBackup and BackupSettings are global (no workspaceId, not in business-models.ts); they are read and written only through src/lib/backup/**, where the raw client is sanctioned.
- The active workspace comes from the signed-in session (user may belong to several workspaces; switching updates the session).

- Oakcloud import (src/server/migration-import/**): the one sanctioned raw-client folder for OakcloudImport, which is install-wide (no workspaceId).
  Its services take a ctx and check assertOakcloudImportAccess first (feature flag: on unless OAKCLOUD_IMPORT_ENABLED=false, a signed-in person in the portal, backup:update).
  The upload route POST /setup/backup/import/upload is outside the middleware matcher; it checks same-origin, the session and the declared length before it streams the body to STORAGE_PATH/imports.
  Only one preview or import runs at a time, by a Postgres advisory lock held on one pinned connection.
  The password is used for one run and is never stored, logged or audited.
## 3. Request context
- Every service function takes (ctx: Ctx, input) where Ctx = { userId: string | null; workspaceId: string; roleId: string | null; actor: "person" | "agent" | "system"; channel: "portal" | "client-link" | "mcp" | "score" | "system"; actorName?: string; ip?: string; agentAct?: string }.
  agentAct is set only by runMcpTool, and only for a tool of kind "act" (it holds that tool's exact name). It is never set for a person, a system ctx or a read, write or report tool.
  assertPersonOrAgentAct(ctx, toolName, message) passes a person, a system ctx, or an agent ctx whose agentAct equals exactly toolName; agentActPasses(ctx, toolName) is true only for that last case and is used at the strict guards that also refuse system ctxs.
  Every other agent ctx meets the guard unchanged, so a pass for one act tool opens no other guard. userId and roleId are null for system work and client links.
- System work (jobs, the seed) builds its ctx with makeSystemCtx(workspaceId, actorName, grants = []) from src/lib/ctx/system-ctx.ts.
  A ctx with roleId null passes requirePermission only for the "resource:action" grants given there (hasPermission reads them from a private store keyed by that exact object), and for nothing by default.
  Never spread or copy a system ctx: the copy has no grants.
  Services have no special system path.
- Server actions / route handlers build ctx from the session with requireCtx(). Services never touch cookies: server actions and route handlers set and clear the session cookie.
- Public client pages build a restricted ctx from the link token (actor "person", channel "client-link").
- Public-surface rule: pages under src/app/(public) are plain server-rendered HTML and every write goes through a route handler (for example POST /r/[token]/upload, which answers 303 back to the page), never a server action.
  The handler resolves the token, rate-limits, builds the client-link ctx and calls a service; the page learns the outcome only through a short notice code (?msg=uploaded|rate|invalid|closed|failed), never an error message.
  Public pages show no staff names. One exception: the signing page may name who sent the envelope (the member's name, else the firm), once the access code, if any, has been passed.
  The signing page (/s/[token]) needs JavaScript: fields are filled on the document and the signature is drawn or made in the browser. Without it the page says so. Its writes are still plain forms posted to the route handlers, except saved progress: the page posts the answers to POST /s/[token]/save with fetch as the signer works.

## 4. Writes: permission + audit
- Every write is a service function that: (1) validates input with zod, (2) calls requirePermission(ctx, resource, action) where action is "read" | "create" | "update" | "delete" | "approve", (3) performs the change inside a transaction, (4) writes an AuditLog row in the same transaction via writeAudit(tx, ctx, { action, resource, resourceId, summary, before?, after? }).
- Agents (actor "agent"/"score") only propose, EXCEPT the tools of kind "act", a short fixed list of 8 (section 8e: the six sends and billing mark, plus generate_document and prepare_envelope, which only make drafts) that run directly. A proposal is a Proposal row that a person with "approve" permission applies. The audit entry records both: "Drafted by <agent>, approved by <person>".
  Rule change 2026-11-30 (owner: "I want it to be able to send email and billing at least. For high risk activities like delete, changing settings/users, starting backup should prompt for approval; restore is solely a manual operation."). This rule lives here in section 4; section 5 is errors and results.
  An act call writes the existing MCP call audit and the service's own audit row, whose summary starts "Via Score: " (Score's token, named "Score connection") or "By agent <token name>: " (any other token); writeAudit adds the prefix when ctx.agentAct is set.
- Masked data: ID numbers are stored encrypted and returned masked (S••••421D). Revealing calls revealIdNumber(ctx, contactId), which writes a VIEW audit entry.

## 5. Errors and results
- Services throw typed errors from src/lib/errors.ts: NotFoundError, PermissionError, ValidationError, ConflictError. Route handlers/actions map them to HTTP 404/403/422/409 or to form errors.
- Proposals: a write that an agent may only propose returns WriteResult<T> from src/lib/proposals/write-result.ts ({ kind: "done"; value: T } | { kind: "proposed"; proposalId: string }); isProposed() in src/lib/proposals/is-proposed.ts narrows it.
  New services use this shape.
  A value that becomes a Json column goes through toInputJson / toInputJsonObject (src/lib/db), which check that it is plain JSON; do not cast to Prisma.InputJsonValue.
  Services that either apply a change or only propose it (tasks, pipelines, client services, deadlines, calendar, catalog, communication, rules) return the applied value when they apply it and ProposedResult ({ kind: "proposed"; proposalId: string }, from write-result.ts) when an agent only proposes; isProposed() narrows both shapes.
  Callers never test for a Proposal row (resource, changes) or for "proposalId" in the result.

## 6. Staff and public processes
- One codebase, two processes.
  APP_SURFACE env var: "staff" (default) or "public".
  The public process serves only (public) routes and /verify; any other path returns 404.
  It binds to PUBLIC_PORT (forwarded by the user's firewall, HTTPS via the user's certificate).
  The staff process binds to the local network on PORT (default 3100).
- Never decide the surface from request headers.

## 7. Time, money, ids
- Date-only columns (@db.Date, for example Company.incorporationDate and due dates) hold UTC midnight of the calendar day; write them with dayKeyToDbDate and read them with storedDayKey.
  Time zone Asia/Singapore everywhere (TZ is set in the npm scripts, in server.mjs when it is not already set, and in tests).
  Dates displayed as "25 Nov 2026"; datetimes "25 Nov 2026, 11:24".
  Money in SGD as "S$1,200.00" (integer cents in the database).
  Money columns are BigInt cents (never Decimal or float); rates and quantities are Decimal.
- Ids are cuid strings.

## 8. Email, storage, AI, jobs
- Email: sendMail(ctx, msg) in src/lib/mail. MAIL_MODE=outbox (default) writes to the OutboxEmail table and storage/outbox/; MAIL_MODE=smtp uses the SMTP connector settings entered in Setup › Connectors.
- Storage (src/lib/storage): storeFile(ctx, input) in store-file.ts writes the bytes and a StoredFile row; readStoredFile(ctx, fileId) in read-file.ts returns the metadata and bytes. getStorageProvider() in get-storage-provider.ts returns the active StorageProvider (types.ts: id, put, get, remove, exists); the LocalDiskProvider (local-disk-provider.ts) stores under STORAGE_PATH (default ./storage).
  Helpers: buildStorageKey, assertSafeKey, sanitizeFileName, storeFileSchema.
  StoredFile table holds metadata.
  Other providers (S3, OneDrive, Google Drive) are added later behind the same interface.
- AI: complete(ctx, { purpose, messages }) via an AiProvider interface; providers come from Connector rows of type "ai"; OpenRouter first and default.
- Jobs: registerJob(name, cron, handler) in src/lib/jobs; handlers are idempotent; each run writes a JobRun row.
  Built-in jobs (register-core-jobs.ts): cleanup-auth ("17 3 * * *"), esigning-reminders and esigning-expiry (section 8a), billing-reconcile ("23 3 * * *"; generates billing occurrences and refreshes coverage issues in every active workspace, system ctx with billing read, create and update), forms-cleanup ("47 3 * * *", registered after billing-reconcile; purges expired form drafts and orphan form uploads), deadlines-reconcile ("37 3 * * *") document-request-reminders ("15 9 * * *", Singapore time; sends the reminders due on open requests, using a system ctx with vault:read and vault:update grants) and task-stages-advance ("11 * * * *", hourly at :11; for every active workspace, advanceTaskStages completes Wait until stages whose date has come, then completes Form and Document request stages whose linked form or request was answered; idempotent, system ctx limited to tasks update). deadlines-reconcile re-plans every active service 18 months ahead through reconcileServiceDeadlines (it follows the rule rows a service has and never adds rules to a service: attaching a variant's rules to a service with none is opt-in, attachMissingRules, needs services:update and is used by scripts/deadlines/regenerate-deadlines.ts; service-less deadlines the company already holds for the same filing are linked as delivered by the service, close ones are held back and reported); services also trigger it (triggerDeadlineReconcile) after a year-end or incorporation change, a parameter update, a service resume, a rule publish and a calendar change.
- Links sent to clients (document requests, signing) keep the token encrypted (publicTokenEncrypted) so staff can copy the link again; the hash is for lookup.
  Only the SHA-256 hash is ever used to look a link up; the clear token is shown only inside mail and to staff who copy the link.
- Link base URL: client links are built on APP_PUBLIC_URL (what clients can reach), falling back to APP_URL when it is empty (src/server/requests/public-base-url.ts). Both are validated as URLs in src/lib/env.
- Request links expire: expiresAt is 30 days after the later of the due date and the moment the request is created or sent (set at creation and again at sending).
  After it, the public page shows an expired state and uploads are refused; requests made before expiry existed have no expiresAt and never expire.
  Reminders skip expired requests.
- Uploads (src/lib/uploads, src/server/vault): the real type is detected from the file bytes (PDF, PNG, JPEG, DOCX, XLSX), never from the name or the browser's type; at most 25 MB; the Next.js serverActions bodySizeLimit is 30mb so the form fields fit around a 25 MB file.
  A file that fails a check is never stored.
  Client uploads reach the vault only through clientUploadForItem, which is the only code that marks a request item received; if that step fails the vault document is moved to the bin (discardOrphanVaultDocument). uploadVaultDocument never changes a request item.
- Template data: one builder. loadCompanySnapshot (src/server/templates) reads a company and buildSnapshotData (src/lib/templates) turns it into exactly the keys of PLACEHOLDER_CATALOGUE and REPEAT_BLOCKS; the template preview and document generation both use it.
  ID numbers appear only masked (officer.idNumber).
  Document requests use the "vault" permission resource; the other Phase 3 resources are generation, templates and partials.
- Tests never write to ./storage: tests/setup.ts points STORAGE_PATH at a temp folder, and /storage is git-ignored. deleteTestWorkspace removes every row a test wrote into its workspace.
- Connector secrets are encrypted at rest with ENCRYPTION_KEY (AES-256-GCM) via src/lib/crypto.

## 8a. E-signing
- Public upload routes: POST /r/[token]/upload (request upload) and POST /verify/[id]/check (certificate PDF check, up to 50 MB, the largest stored file) and POST /s/[token]/save (draft answers with pictures, up to 2 MB) are excluded from the middleware matcher in src/middleware.ts, because a matching middleware makes Next buffer a copy of the body.
  Since the matcher no longer shields them, each route refuses server action and RSC headers itself, checks the link (token or certificate id) and the rate limit before reading the body, requires Content-Length and caps the body while streaming (src/lib/http/read-capped-form.ts).
  New public upload routes follow the same rule and are added to the matcher exclusion.
- Saved progress: an EsigningDocumentFieldValue row whose recipient is not SIGNED is a draft (src/server/esigning/public/draft-value-where.ts). Every reader of value rows shows a draft to that signer only: the signing session leaves it out (load-draft-answers hands it to the signing page), completion and backups read final rows only (a restored workspace has no saved progress). POST /s/[token]/save runs the signing checks under the signing lock and refuses a revision that is not newer than the stored one; it has its own limit (esign:save, esign:save-ip) that never uses the consent, sign or decline allowance. Signing replaces the drafts with what was submitted; decline, void, expiry and a corrected signer email delete them with their picture files. That clean-up removes only a PNG named exactly esign-draft-signature.png or esign-draft-initials.png that nothing else refers to (src/server/esigning/public/draft-file-where.ts), and backups leave out the same files. A save carries only what changed since the last confirmed one, and a page told it is stale stops saving and asks for a reload. Each signature and initials box is applied on its own: the page posts `field-<id>=on` with the one signature and initials pictures, and signing refuses any such box without it. A draft row of such a box has value `"on"` (applied), `""` (not yet), or null with a picture file (saved before boxes were applied one at a time, read as applied). A signer who has signed can be unlocked after wrong codes while the envelope is sent, in progress or completed.
- After signing: GET /s/[token]/status (its own limit) answers only a change stamp and whether to stop polling. GET /s/[token]/files/[artifactId] and /s/[token]/files (all, as a zip) serve a signer who has signed a completed envelope the files of the documents their completion copy would hold, never another's; no unsigned address is created. A code signer must have passed the code; one who has signed may ask for a code again while the envelope is sent, in progress or completed.
- Raw reads: only src/server/esigning/public/resolve-signing-token.ts (an EsigningEnvelopeRecipient by accessTokenHash) and src/server/esigning/public/resolve-certificate-by-id.ts (an EsigningEnvelope by certificateId) use the raw client, and eslint.config.mjs allows it in those two files only.
  They return ids only.
  Besides them, the sign-now hand-off reads one account email through src/lib/workspace/load-active-member-email.ts (User and Membership are identity tables the scoped client cannot read), for a user id taken from a signed-in ctx or from a verified signature, in the link's own workspace.
- Sign-now hand-off (a staff member who is also a signer): src/server/esigning/start-sign-now.ts returns <public base>/s/<token>/enter?u=&x=&m=auto|hand&s= only for the signed-in person's own signer row (account email equals recipient email, their turn, envelope open). The HMAC covers recipient, user, sessionVersion, mode and expiry (2 minutes). Accepting it bumps sessionVersion in the same write, so it works once; void, unlock, email fix and a new link cancel it too. It sets the HttpOnly cookie oak_portal_<recipient> (path /s/<token>, 30 minutes, its own MAC prefix), which stands in for the access code only while that user is active and still has the signer's email; it never becomes a code session. Events carry metadata { access: "oakportal" } on VIEWED, CONSENTED and SIGNED, and savedSignature / savedInitials on SIGNED, which the server decides by comparing the submitted picture with the user's saved one. The certificate reads "Signed in to Oakportal". Nothing is mailed. POST /s/[token]/auto-sign applies the saved pictures to that signer's boxes and is the only one-press path; opening a page never signs.
  Every other public e-signing service takes the client-link ctx (linkId = recipient id for /s/[token], envelope id for /verify/[id]) or a system ctx and reads through getScopedDb(ctx); a scoped transaction is typed ScopedTx.
- Other signers' signatures: GET /s/[token]/signatures/[fieldId] serves one as image/png with the same link resolution and rate limit as the document route. It answers only in the sign state (code passed, consent given), only for a signed signature or initials box of another signer still on the envelope, on a document assigned to this signer. No stored file id reaches the browser.
- Token storage: a signing link token is 32 random bytes (base64url).
  The database keeps only its SHA-256 (accessTokenHash, the lookup key) and an AES-256-GCM copy (accessTokenEncrypted) so staff can copy the link again; the clear token is returned to the caller and shown only in mail and to staff who copy it, never logged, audited or stored.
  Sending, resending and the activation of the next signer mint a fresh token (the old link stops working); removing a recipient clears it. Voiding clears the encrypted copy for everyone and the hash for everyone who had not signed; a signer who had signed keeps a link that only says the document was cancelled.
  A recipient with events, email deliveries or field values is never deleted: removedAt is set, the email is freed and every view (get, validate, send, public) leaves it out.
- Completion pipeline (src/server/esigning/public/finish-envelope-completion.ts): the last signer's transaction (per-envelope advisory lock) sets the envelope COMPLETED with pdfGenerationStatus PENDING; finishEnvelopeCompletion then claims the run (PENDING or FAILED to PROCESSING, once), stamps each document with its field values (pdf-lib), stores each signed PDF, the certificate PDF and each signed PDF with the certificate pages at the end (DOCUMENT_WITH_CERTIFICATE; its failure is logged and never fails the run) as EsigningIssuedArtifact with sha256, files vault copies (the envelope's company, or no company for ad hoc), sets COMPLETED and then mails the completion notices (after the response when a signature completed it); any failure sets FAILED and the esigning-expiry job retries (up to five attempts).
  Completion mail attaches the combined files (the plain signed copy plus the certificate where there is none) and goes to signers, CC recipients and extra copy addresses as the settings say and always to the sender, one mail per address; documents set to signers only go to the signers of that document and the sender, everyone gets the certificate.
  Attachments are named by stored file id (MailMessage.attachments, OutboxEmail.attachments as name, id and size), read when sending, never stored in the row. The review step's preview has no finished files yet, so it adds 128 KB to each file that will carry the certificate (CERTIFICATE_PAGES_ALLOWANCE_BYTES). When they do not fit the transport (mail-attachments-fit.ts: Graph 4,000,000 bytes per request, SMTP and outbox 20 MB of files) the mail attaches nothing and links every file: <base>/verify/<certificate id>/download?a=&x=&s= with an HMAC-signed seven-day expiry (readSignedDownload checks it).
  A decline stops the envelope (DECLINED) and mails the sender (the person who sent it, else the creator; only while still an active member, never anyone in their place).
- Jobs: esigning-reminders ("0 10 * * *") sends due reminders; esigning-expiry ("*/30 * * * *") expires overdue envelopes and retries failed completions.

## 8b. Forms and intake
- Saved drafts: a draft lasts `settings.drafts.autoDeleteDays` (Oakcloud's key, 1 to 365; junk reads as 14); a form that stores no number (no `drafts` section, or one the save-for-later switch wrote) keeps 30 days. A save renews the life but never cuts back a later date staff gave. "Email me this link" (POST /f/[publicId]/email-draft) mails the respondent their own link, at most 3 per draft and 30 per form per hour, audited as FORM_DRAFT_LINK_EMAILED; nothing goes out unasked. Staff extend a draft to a chosen day (later than now, within 365 days) with a reason, or delete it with a reason (hard delete as in Oakcloud; the draft and its upload rows go in one step, then the stored bytes are removed, and a stuck file is left for forms-cleanup); both are audited with the reason.
- Public forms: GET /f/[publicId] (page) and POST /f/[publicId]/save-draft, /upload, /email-draft and /submit (route handlers, plain multipart or urlencoded posts that answer 303 back to the page with a notice code only).
  All four posts go through src/server/forms/public/run-form-post.ts: server action and RSC headers refused (403), Content-Length required (411) and at most 30 MB in total (413; each file at most 25 MB), then the order is fixed: resolve the publicId first (an unknown id is a 404 and records nothing), then the rate limits (per-address 60 an hour and per-form 600 an hour, checked before the body is read; a caller with no address gets only the per-form key, never a shared "unknown" bucket), then the access check (unpublished, archived or deleted is a 404; closed is a 303 notice), then the body is read with a cap and the handler runs.
  Resolve, then rate limit, then access check applies to any new public form route.
  The routes are excluded from the middleware matcher (f/[^/]+/(save-draft|upload|submit|email-draft)) like the other public upload routes.
  Only published forms are public; unpublished, archived and deleted forms answer 404.
- Raw reads: only src/server/forms/public/resolve-form-by-public-id.ts (a Form by publicId), resolve-draft-token.ts (a FormDraft by token hash) and resolve-contact-link-token.ts (a ContactFormLink by token hash) use the raw client, and eslint.config.mjs allows it in those three files only.
  They return ids only; everything else builds a client-link ctx (makeFormPublicCtx) and reads through getScopedDb(ctx).
  Public writes are checked by assertCanSubmitForm, not requirePermission.
- Responses: submitFormAnswers is the one path for a finished response.
  It validates, stores the FormSubmission (ID numbers stored as { masked, encrypted }, never in clear), links the files answered (a draft's files move from the draft; files attached at submit with no draft are linked to the submission, not left as orphan FormUpload rows), deletes the draft, marks a personal link used and creates the intake Proposal for mapped answers.
  Resume tokens and personal link tokens follow the token rule in section 8a: only the SHA-256 hash is used for lookup, an AES-256-GCM copy lets staff copy the link again.
  Drafts expire after the form's own number of days (30 when none is stored) from the last save.
  Public pages never show an ID number back.
- Intake model: the inbox lists Proposal rows.
  Proposal.sourceKind (FORM, BIZFILE, DOCUMENT, EMAIL, AGENT, SCORE) says where each came from; a form or BizFile proposal has one ProposalField per changed value (fieldKey, label, currentValue, incomingValue, decision PENDING, ACCEPTED or REJECTED).
  Nothing on a company or contact changes until a person accepts fields and applies them.
  Appliers (src/server/intake/appliers, listed in applier-registry.ts, found by field key prefix) write through the normal services (updateCompany, setCompanyAddress, updateContact, logCommunication), so permissions and audit apply as for any write. applyProposal claims the proposal (status APPROVED while it runs), applies the accepted fields, then sets APPLIED (all applied) or PARTIAL (some failed); a run that applied nothing releases the claim back to PENDING; rejecting sets REJECTED.
  Agent proposals with no field rows are approved through approveAgentProposal, which needs an applier for the resource.
- Approval roles: intake needs the "forms" and "intake" resources.
  Admin and Manager hold approve;
  Staff has read, create and update but not approve.
  Decision, recorded: keep it that way.
  Only a signed-in person decides or applies (assertPersonDecision); agents and Score only propose.
- Public form ids and views: resolveFormByPublicId returns the canonical public id and refuses (404) an id that differs from its trimmed form (space, tab, newline or NBSP padding), on every public form route; rate-limit keys, cookie names and cookie paths use only that canonical id.
  GET /f/[publicId]/seen counts one view per browser session and does not count a prefetch or prerender (Sec-Purpose, Purpose or Next-Router-Prefetch), an image another site embeds or a pixel opened as a page (Sec-Fetch-Site, Sec-Fetch-Dest); it takes its rate-limit slots with consumeRateLimit and keys them by an HMAC with a subkey derived from ENCRYPTION_KEY by HKDF (deriveSubkey, label form-view-rate), with an IPv6 visitor bucketed by /64.
  The intake review shows an agent-proposed fromEmail as the read-only line "From (sender address)"; the Communication list shows the staff name as From for outbound messages.

## 8c. Money, billing and agreements
- Permissions: "fx" (exchange rates) and "coa" (chart of accounts) are read by Manager, Staff, Auditor and Report Viewer; only Manager and Admin create, update or delete.
  Billing and service agreements share the "billing" resource (decision recorded: there is no separate agreements resource);
  Staff and Report Viewer read it, Manager creates and updates.
  Activating an agreement also needs services:create; the completion hook runs under a system ctx with only AGREEMENT_ACTIVATION_GRANTS.
- Money is BigInt cents; exchange rates are scaled integers (src/server/fx/rate-scale.ts), converted with round-half-up.
  The MAS sync is a gate: parsing is in src/server/fx/mas, nothing fetches until a connector is set up.
  The standard chart of accounts (system accounts) is seeded into every workspace; sample manual rates and billing are seeded into oaktree only.
- Billing: a ClientServiceFeeLine is PREPAID (follows its schedule) or POSTPAID (raised when its trigger filing is Filed; may carry tiered pricing, priced when a quantity is entered). generateBillingOccurrences is idempotent (unique key) and reprices open rows dated today or later.
  A zero amount is a coverage issue unless the line is tiered or isIncluded (an explicit "included at no charge").
  Occurrence changes are audited.
- Variant default fees: assigning a service applies the variant's fee templates inside the same transaction through applyDefaultFeeLinesInTx (no extra permission check; decision recorded: applying the defaults is part of assigning the service).
  The public applyDefaultFeeLines needs billing:create.
- Agreements: draft, letter, signing envelope, activation.
  Fee lines carry billingTiming, postpaidTrigger, tieredPricing and isIncluded, and are copied to the client service fee lines on activation (postpaid lines get no schedule start).
  Zero fees block sending and activation unless isIncluded or tiered.
  After the e-signing run is marked done, finishEnvelopeCompletion calls onEnvelopeCompleted (errors are logged, never fail the run). terminateAgreement ends all its services and cancels the agreement in one transaction (endServiceInTx); it refuses up front if a service starts after today, and needs a signed-in person.

## 8c. Billing views and filters
- Billing tabs: Open, Upcoming, Due, Overdue, Billed, Waived, All.
  Upcoming, Due and Overdue are date slices of OPEN occurrences, judged on the occurrence's expected (billing period end) day key against today in Singapore: Overdue is before today, Due is today up to and including today + 14 days (BILLING_DUE_WINDOW_DAYS), Upcoming is later than today + 14 days.
  Open is every OPEN row;
  Billed, Waived and All keep their status meaning.
  The same rule gives the timing pill (deriveBillingTiming).
- Filters live in the URL: tab, q, companyId, family (service family name), from and to (inclusive expected-date range, YYYY-MM-DD).
  They combine with AND with the tab's date rule, apply to the counts on every tab, and carry through to the CSV export.
  Malformed dates are dropped.
- Services roster: status switch Active, Paused, Ended, All, with Archived in the "..." menu (URL param status), and family chips (URL param family); search covers company name, UEN and service name.
  Pipelines: Duplicate and Archive/Unarchive need tasks:create / tasks:update, each writes an audit row; archived pipelines leave pickers but keep serving existing tasks.

## 8c. Setup, bin, backups, connectors
- Roles: backup and mcp are Admin-only (a backup download holds the whole workspace;
  MCP tokens give an agent access to it).
  Manager reads connectors but cannot change them;
  Auditor reads everything except backup, mcp and connectors.
  Admin holds audit:read, bin read/update/delete, workspace read/update and connectors read/create/update.
  Seeded from prisma/seed-data/roles.ts.
- Jobs: bin-purge ("27 4 * * *"; hard-deletes bin records deleted over 30 days ago, one workspace at a time under a system ctx with bin:delete) and workspace-backups ("*/15 * * * *"; runs due backup schedules under a system ctx with the backup grants).
  Generated documents the system retired itself (GeneratedDocument.discardedBySystem, for example a failed agreement draft) are clean-up, not user deletions, so the bin does not list them; the purge still removes them.
- Backups are built in memory today. Streaming for large workspaces is deferred to deployment hardening.
- Audit export: capped at 5,000 rows (AUDIT_EXPORT_LIMIT); the service reports truncated, the page shows a note and the route sends X-Export-Truncated.
- Connectors: MAS sync reads the default MAS_RATES connector and refuses when none is set up.
  AI settings carry an optional per-purpose model map (purposeModels, in the encrypted AI config): complete() uses the purpose's model, else the default.
  Every AI call writes a ConnectorUsageLog row (purpose as operation, model, tokens if returned, success or a short failure code); the prompt and the answer are never stored.

## 8d. Connector security, backups, passwords, invites
- Secret re-entry: a saved connector secret is only reused while the connector's destination stays the same.
  DESTINATION_KEYS (src/server/connectors/destination-keys.ts) lists the settings that name the destination per type (AI provider;
  SMTP host, port, secure;
  SharePoint tenantId;
  MAS endpoint; screening baseUrl).
  When a save changes one of them and a secret was saved, assertSecretReentered refuses a blank secret ("Enter it again because the server changed") before the merge, so the saved secret is never sent to a new server.
- SSRF policy: every outbound connector call first goes through resolveAllowedHost(host, { kind, port }) in src/server/connectors/assert-allowed-host.ts, which resolves the name and checks every resolved address.
  Link-local, unspecified, multicast and reserved addresses are refused for every kind and environment.
  HTTP connectors (kind "http") call public APIs: in production loopback, private and IPv4-mapped IPv6 addresses are refused too; outside production only loopback is allowed.
  SMTP relays (kind "smtp") may be on the LAN or localhost, so loopback and private addresses are allowed, but only on ports 25, 465, 587 and 2525.
  HTTP probes do not follow redirects and test messages never echo an HTTP status.
  The SMTP test connects to the resolved IP and keeps the host name as tls.servername.
- Backup redaction: backups never carry a clear token or a link-copy. redactBackupRows (src/server/backups/redact-backup-rows.ts) blanks, per row before encoding, the OutboxEmail message bodies and attachment lists (file names may be private) and the AES-256-GCM link copies (ClientRequest, EsigningEnvelopeRecipient, FormDraft, ContactFormLink).
  SHA-256 hashes are kept because they are lookup keys.
  A backup download writes a BACKUP_DOWNLOADED audit entry before the bytes are returned.
  Pruning only removes completed SCHEDULED backups.
- Passwords: verifyPassword (src/lib/auth/password/verify-password.ts) accepts bcrypt and Argon2 (argon2id or argon2i) hashes; an unknown format or damaged hash is simply "no".
  After a good Argon2 sign-in the caller re-hashes with bcrypt (cost 12, before the transaction opens) and upgradePasswordHash swaps it in only if the stored hash is still the one checked, with a PASSWORD_HASH_UPGRADED audit entry that never holds a password or hash.
  New passwords are always bcrypt.
- Invites: an invitation (set-password) link works for 7 days (INVITE_TOKEN_TTL_DAYS in src/server/admin-identity/invite-ttl.ts); the invite mail says so. The password reset link stays at 30 minutes.
- Agent tokens: suspending a person (deactivateMember) or removing them (removeMember) revokes the active agent tokens they created in that workspace in the same transaction (revokeMemberAgentTokens); a Score connection that used one of them is disconnected.
  Both first lock the Admin memberships (lockAdminMemberships) so two concurrent changes cannot pass the last-Admin check together.

## 8d-2. Backup lock (backup password)
- One password locks every new backup, install-wide: BackupSettings is one global row (no workspaceId), so setting, changing or removing the password applies to all workspaces and to the scheduled run.
  Only a person with backup:update sets, changes or removes it (never an agent); changing or removing needs the current password.
  Audit: BACKUP_LOCK_SET, BACKUP_LOCK_CHANGED, BACKUP_LOCK_REMOVED and BACKUP_LOCKED_DOWNLOAD, written in the same transaction and never carrying the password, verifier or key.
  Because the lock is install-wide, a lock change writes one audit row into every workspace (write-audit-in-all-workspaces.ts); lock writes are conditional on the lock still being the one that was read.
- Format (src/lib/backup/lock/lock-constants.ts): a locked file is named *.oakbackup, stored with the mime type application/x-oakportal-backup, and holds a 57-byte header (magic OAKBKLK1, version, KDF id, scrypt logN/r/p, lockSalt 16, fileSalt 16, nonce 12), then the AES-256-GCM tag (16) and the ciphertext of the gzipped tar.
  The header is the GCM additional data, so any change to it fails opening.
  Key: scrypt(password, lockSalt) gives the key-encryption key (KEK);
  HKDF(KEK, fileSalt) gives the file key.
  The header is parsed and bounds-checked before any key derivation.
- Keys in BackupSettings: passwordVerifier (Argon2id hash, used only to check a typed password), lockSalt, wrappedKeyCiphertext (the KEK sealed with encryptText under ENCRYPTION_KEY, so the scheduled job can seal with no person present).
  The password itself is never stored. passwordCiphertext is unused.
- Verifier: Argon2id at 64 MiB and 3 passes (lock-constants.ts), compared in constant time.
  A typed password is checked against the verifier for files made under the current lock.
  Files made before a change or removal are checked by trying to open them (the GCM tag only passes with their own password).
- Sealing: createWorkspaceBackup seals the gzip through sealBackupBytes when a password is set, for manual and scheduled backups alike. With no password the file is a plain .tar.gz.
- Download: the plain GET /setup/backup/[id]/download refuses a locked backup and points to the form on Setup > Backup.
  The form posts the password to POST /setup/backup/[id]/download-locked (the password is never in a URL), which checks it against that file, audits and returns the file.
  Restore preview of a locked backup needs the password too.
- Restore over live data (restore-workspace-backup.ts):
  - Requires: backup:update, the typed RESTORE, the password when the backup is locked, the same workspace and schema migration, and a size under RESTORE_MAX_BYTES.
  - Order: takes the install import lock, sets Workspace.restoringSince (scoped writes are refused meanwhile), takes a safety backup, then replaces the workspace's rows in one transaction and writes BACKUP_RESTORED.
  - Never replaced: roles, memberships, role permissions, the audit history, sessions, other workspaces and passwords.
  - An older backup (an earlier migration this database applied) is restored only when every migration since is on the SAFE_TO_CROSS list (src/lib/backup/restore/safe-migrations.ts: schema-only, additive, no row changes, or its row change is repeated by replay-migration-row-fixes.ts); otherwise it is refused naming the first migration not on the list. EVERY FUTURE MIGRATION MUST BE ADDED TO THAT LIST if it is additive; one that updates, inserts or deletes rows of a backup model must not be added unless the restore repeats the change (replay-migration-row-fixes.ts). Insert columns are worked out at insert time from the rows after the credential carry-over (never before), so a restore never drops a revoked or cancelled value. File-only refusals (unknown record type, a required column with no value) happen before the safety backup, so a refusal changes nothing. The preview lists the record types the backup lacks that will be cleared, with current counts.
  - Credentials and client links keep their live revoked, cancelled or expired state; ones only in the backup come back revoked or voided.
  - Stored files missing on disk at backup time are listed in the manifest and stay missing after a restore.
- Old files keep the old password: changing or removing the password affects new backups only; earlier locked files open only with the password they were made with.
  The scrypt settings (logN, r, p) are stored per lock in BackupSettings (scryptLogN, scryptR, scryptP) and written into each file's header, so they can be changed later without breaking old files; the header bound uses the OpenSSL scrypt memory formula (scrypt-memory-bytes.ts), and sealing refuses when the stored settings are missing.
- Password attempts are rate limited (take-password-check.ts): 5 a minute and 20 an hour, per person and per backup, for download, restore and the current-password check on change or remove.
- confirmLockedDownload checks the password, audits, and returns the file itself (there is no passwordConfirmed flag); the download-locked route uses that file and refuses Sec-Fetch-Site: cross-site posts.
- Offline tool: scripts/backup/decrypt-backup.ts <locked> <out> opens a locked backup with its password alone. It uses no database and no ENCRYPTION_KEY, reads the password from a no-echo prompt or stdin, accepts no options, and never overwrites its output.

## 8e. MCP endpoint (agents)
- Endpoint: POST/GET/DELETE /mcp (src/app/mcp/route.ts, Streamable HTTP, a fresh stateless server per request, handled by src/server/mcp/handle-mcp-request.ts).
  It exists on the staff surface only; middleware lets /mcp through without a session cookie because the handler does its own bearer-token authentication, and on the public surface it is a 404.
- Loopback only: server.mjs passes the socket address as x-oak-socket-ip, and the request is refused (403) unless it is a loopback address (127.0.0.0/8, ::1, ::ffff:127.x), unless MCP_ALLOW_LAN=true. server.mjs also sends x-oak-socket-sig, an HMAC of the address keyed from SESSION_SECRET (sign-socket-ip.ts; trusted-socket-ip.ts checks it), so a client cannot send the address header itself.
  A missing or invalid signature counts as not loopback, so under "npm run dev" (no server.mjs) set MCP_ALLOW_LAN=true.
  With TRUST_PROXY=true the socket is always the proxy, so server.mjs sends no socket address and /mcp is refused unless MCP_ALLOW_LAN=true (turn that on only on purpose; document it in Setup > MCP).
- Token authentication (authenticateAgent), in this order: Authorization: Bearer <token> parsed; the token's hash looked up (only the hash is stored); not revoked; not expired; the creating person must have an ACTIVE account (User.status) and still hold an ACTIVE membership in that workspace.
  A bad, revoked or expired token is a 401, a creator who lost access is a 403, a non-loopback socket is a 403, a JSON-RPC batch (an array body) is a 400 (one message per request), and going over the allowance (120 tools/call a minute per token, counted atomically with an advisory lock per token, consumeRateLimit) is a 429; each has a short message in a JSON-RPC error body. lastUsedAt is touched at most once a minute.
- The agent ctx is { actor: "agent", channel: "mcp", actorName: the token name } with the creator's userId and roleId, so permission checks use the creator's role. The token name shown is "<token name> (agent)".
- Scopes and live switches: a token carries a list of tool names (its scopes). tools/list shows a tool only if it is in the scopes and its switch is on; tools/call checks both again at call time (run-mcp-tool.ts), so turning a tool off in Setup stops it at once.
  Exception (30 Nov 2026): the token of the CURRENT Score connection (ScoreConnection CONNECTED with tokenId = that token) follows the switches. effectiveScopes (auth/effective-scopes.ts), called once in handle-mcp-request.ts, gives it every switched-on tool at each request (tools/list and tools/call), so a newly switched-on tool needs only "Reload MCP" in Score, no new token. The scopes stored on that token are a display snapshot and do not limit it. Every other token keeps its explicit scopes; a disconnected or revoked Score token is refused (401) as before.
  The tool catalogue is src/lib/mcp/tool-catalogue.ts; handlers are listed in src/server/mcp/tools/registry.ts.
  Switches are per workspace (set-tool-enabled.ts).
- Proposals: agents only propose, except the act tools below.
  A write tool either calls a service that turns an agent call into a PENDING Proposal (createTask), or uses createAgentProposal (src/server/mcp/propose.ts: a Proposal with sourceKind AGENT, ProposalFields and a PROPOSAL_CREATED audit row, in one transaction).
  A person with intake "approve" decides it in the inbox.
  Whole-resource proposals without fields (tasks, communication) are approved through an applier with wholeResource (task-applier, communication-applier) that calls the owning service with the approving person's ctx; document-request proposals (changes.op "createDocumentRequest", changes.fieldsVersion 2) carry one ProposalField per thing sent: "vault.request.items", "vault.request.recipients", and, when the agent gave them, "vault.request.message" and "vault.request.dueDate".
  Recipients are stored as contactId only (the company's primary contacts with an email); getIntakeItem resolves names and emails when shown (showRecipientFields), for viewers with contacts:read, and others see only a count. document-request-applier (createAndSendDocumentRequest, as the approving person) uses ACCEPTED fields only, with no fallback to the stored changes: no accepted documents is NO_ITEMS, a rejected message or due date is none, no accepted recipients is refused, each recipient is rechecked as still a linked contact with an email.
  It also requires sourceKind AGENT and op createDocumentRequest, and refuses proposals made before the message and due date were fields (no fieldsVersion), with a message to reject and ask again. vault-financial-applier (changes.op "financialUpdate" or "financialApprove", section 8g) is the whole-resource applier for fieldless vault proposals.
  Resources with no applier can only be rejected.
- Act tools (kind "act", the fixed list of 8; added 2026-11-30, grown the same day): send_client_email, send_document_request, send_request_reminder, remind_signers, remind_form_draft, mark_occurrences_billed, generate_document, prepare_envelope. They run directly with no approval. The last two are described under "Onboarding tools" below.
  - Off by default: resolveToolStates treats a tool with no saved switch as on, except kind "act", which is off until an Admin (mcp:update) switches it on in Setup > MCP and agents ("Acts directly" group). Token scopes stay explicit, so an existing hand-made token never gains an act tool; the Score connection token follows the switches (section 8e), so it does once an Admin switches the act tool on.
  - Guard pass: runMcpTool sets ctx.agentAct = tool.name for an act tool (section 3). Each act tool's service takes the pass at its one guard (assertPersonOrAgentAct, or agentActPasses at the strict guards). No other guard changes. Permissions are still the token creator's (requirePermission on the resource and action the service already uses).
    The billing pass is on the guard line inside markOccurrencesBilled only, not on the shared assert-person-ctx.ts: enter quantity, defer, reopen and waive stay person-only.
  - Idempotency: every act tool takes an optional idempotencyKey (8 to 80 characters of A-Za-z0-9_-). The table AgentActionReceipt (workspaceId, tokenId, tool, key, argsDigest, result, completedAt; unique on workspaceId, tokenId, tool and key) is claimed before the call runs; argsDigest is a SHA-256 of the canonical arguments without the key. A repeat with the same key and the same arguments returns the stored outcome (success or failure) and does nothing; the same key with different arguments is refused ("This idempotency key was used for a different call. Use a new key."). Without a key nothing is deduplicated. Migration 20261201140000_agent_action_receipts.
    Receipts are in backups and AgentActionReceipt is a replaced model on restore (restore-model-sets.ts): after a restore the receipts are those of the backup, so a key used after that backup can run again. An older backup has none.
  - Limits: there is no daily cap, only the existing 120 calls a minute per token.
  - Warning: send_client_email lets an agent email any contact on file, in any company the token can read, with free text, with no approval and no cap. A planted instruction in a document or email could lead it to send one client's information to another client's contact. An Admin who switches it on accepts that; the "Via Score" history is the check (docs/SCORE-SETUP.md section 4).
  - send_client_email { companyId, contactIds 1 to 10, subject up to 200, body up to 8000 }: plain text, no attachments. Recipients are resolved on the server: each contact must be live, linked to that live company (live link), active and have an email on file, or the whole call is refused with nothing sent. No input takes an address. Subject and body go through assertNoSensitiveText (ID numbers, whsec_). It queues through the normal mail queue and logs a Communication (out, email) whose fromUser is the token's creator (a Communication has no agent author, so the communications list shows that person as the sender) and an audit row whose summary starts "Via Score" or "By agent <name>". The mails are delivered after the transaction commits; a delivery that fails is reported by contact id in the result (emailedContactIds, failedContactIds, note), not thrown, because the log already stands and a retry would mail the others twice. A failure is also written as a COMMUNICATION_EMAIL_FAILED audit row on the communication and as a "Not delivered to: <names>" line appended to its body; the "Emailed N" audit row is written after the sends and only for contacts actually reached. Nothing resends from the outbox: the note tells the agent a person must follow up.
  - send_document_request takes the same input as request_documents_proposal and runs createAndSendDocumentRequest (primary contacts with an email). It returns { requestId, sent: true, emailedContactIds, failedContactIds, note? }; a partial send (PartialSendError) is returned, not thrown, with a note that the request exists and must not be created again. It throws only before anything was created or sent. send_request_reminder (sendManualRequestReminder: a sent, open request with items still waiting, at most once per 24 hours per request, counted by audit rows; vault:update; the check and the audit row are written together under a lock before any mail goes out, so a crash cannot let a retry mail everyone again, and a run where every mail failed still uses the window; the result reports failedRecipients by name and, when nobody was reached, a note that a person must follow up), remind_signers (esigning: each signer is emailed a reminder or resend at most once an hour, whichever way it is started; the result lists those left out in skipped, with when each can be reminded, and a run where every signer is inside the hour is refused) and remind_form_draft (once per draft per 24 hours, 5 per form per hour, unchanged) run the same rules a person gets. The job function sendRequestReminder stays person and system only.
  - mark_occurrences_billed { occurrenceIds 1 to 100, invoiceRef?, billedOn? } needs billing:update.
  - Ids an agent cannot discover: no read tool returns a requestId or a form draftId, so send_request_reminder and remind_form_draft work only with an id from a trigger payload or a person.
- Onboarding tools (2026-11-30, second round; owner: "create billing should be allowed and require approval"): 7 tools in all. Read: list_service_catalogue (active services and variants with default fees, alreadyActive per company) and list_templates (active templates and the answers each needs; ID-number fields are marked personOnly). Write (proposals): create_company_proposal, add_service_proposal (which also sets up the billing schedule), send_envelope_proposal. Act: generate_document and prepare_envelope.
  - Guard passes: the act list is now 8 and 8 guard lines now accept the new passes (one tool per line, never shared): generate_document opens startGenerationBatch, validateBatchItem and renderBatchItem; prepare_envelope opens createEnvelopeDraft, setEnvelopeDelivery, addEnvelopeDocument, setEnvelopeRecipients and autoPlaceSignatureFields. sendEnvelope, setEnvelopeFields, voidEnvelope, finaliseGeneratedDocument and updateDocumentContent stay person-only for both, so neither tool can send, place fields by hand or finalise. Both are off by default like the other acts.
  - Field-key prefixes: newCompany., service. and envelope. (isAgentWriteField), so Apply accepted changes cannot bulk-accept them. The exception is a new company read from a BizFile (proposal source BIZFILE; an agent cannot write that source): its newCompany. fields start accepted and Create company applies them as a whole, and a person may correct a detail first (not the UEN). The prefix is not company. because that one belongs to the company-profile applier (updates to an existing company) and is not an agent-write prefix; reusing it would let a new-company field be claimed by the wrong applier and be bulk-accepted.
  - Done-markers: the add-service and send-envelope appliers write an audit row (INTAKE_SERVICE_ADDED, INTAKE_ENVELOPE_SENT) naming the proposal once the main step is done. A re-apply after a later failure sees the marker and only finishes the rest (service cycles) or does nothing (a second send), so the service or the mail is never made twice. The new-company applier needs no marker: a repeat meets the UEN clash.
  - Approver check: each applier calls assertApproverMay for the permission the change needs: companies:create; services:create, deadlines:create and catalog:read (the applier re-reads the variant and its fee lines to check the fee digest); esigning:update.
  - Re-linking: a person with intake:approve can change the company of a pending item, so the add-service and send-envelope appliers refuse when the linked company differs from the company in the stored changes ("This item is linked to another company. Propose it again.").
  - Marker transaction (known limit): assignServiceVariant and sendEnvelope open their own transactions and take no tx, so the done-marker is written just after them, not in the same transaction. A crash in between leaves the item pending; the duplicate guards (an active service of the variant, an envelope no longer a DRAFT) still stop a second effect, and a person can reject the item.
  - Agent answers: the key rule for generate_document is stricter than isIdNumberKey (which other callers keep): a key is refused when its letters-only form contains nric, passport, identification or identitycard, or has fin or ic as a whole word, or ic followed by number/no, so passport2, director_nric_2, nricOfDirector, icNumber, myIC and finNo are all refused. Values are refused for NRIC/FIN and passport-like shapes ([A-Z]{1,2}\d{6,9}). Every free-text field of create_company_proposal is scanned, including primarySsicCode.
  - send_envelope_proposal stores recipient names only in the visible field ("Send to 2 signers: ..."), never email addresses, so a reviewer without contacts access sees none. It refuses a share-link envelope ("a person sends it from the envelope page"). prepare_envelope refuses a non-PDF vault document before the draft exists and reports a failure after the draft with a fixed message and the draft id; the detail goes to the server log.
  - create_company_proposal prefills from the local AcraEntity mirror only (no connector call) and only when the creator holds acra:read; the agent's own values win. It proposes no officers, shareholders or ID numbers, and the applier reads accepted fields from an allowlist, never changes. It is refused for a UEN that is live or in the recycle bin, a live company with the same name, or a pending proposal for the same UEN (from an agent or from a BizFile); a clash that appears later is refused again at apply.
  - ID-number answers are refused by key name (the same test list_templates uses for personOnly) and by value (assertNoSensitiveText), so an agent cannot fill director.nric, idNumber or passportNo in generate_document; a person fills them. generate_document makes one DRAFT generated document only: it never finalises, files, sends or creates an envelope.
  - prepare_envelope takes documents as [{kind: "generated" | "vault", id}] and signerContactIds (1 to 10); there is no email or address input. Signers are resolved on the server with the send_client_email rule (live contact, live link to the company, an email on file, no shared email), and only FINALISED generated documents are accepted, so a person always finalises first. Delivery is EMAIL with the wizard defaults otherwise: signing link only (no one-time code), links never expire, no reminders, signed copies to signers and CC on. The signed documents always carry the certificate of completion. The envelope is left as a DRAFT and the tool never imports or calls sendEnvelope.
  - send_envelope_proposal needs a DRAFT envelope with no send problems and stores a digest (envelope-draft-digest.ts) of its title, message, delivery, documents, recipients, assignments and field definitions. At apply the digest is recomputed: any change since the proposal (including edits that do not touch updatedAt) is refused with "changed since the proposal", the item stays pending and nothing is sent. The send runs as the approving person.
  - No restore: nothing in these tools reaches a restore or purge (no-restore-reach.test.ts still passes unchanged).
- Newer proposals (kind "write", names end in _proposal, approved in the intake inbox): enter_quantity_proposal, defer_occurrence_proposal, reopen_occurrence_proposal, waive_occurrence_proposal (billing); delete_record_proposal; invite_member_proposal, change_member_role_proposal, suspend_member_proposal, reactivate_member_proposal; workspace_setting_proposal; start_backup_proposal. Their field keys start with billing., delete., member., setting. or backup. (isAgentWriteField), so Apply accepted changes cannot bulk-accept them.
  - Approver check: each new applier first calls assertApproverMay (src/server/intake/appliers/assert-approver-may.ts), which requires the approving person to hold the underlying permission (billing:update, <resource>:delete, users:create or users:update, workspace:update, backup:create), not only intake:approve. Without it the apply is refused with a plain message and the proposal stays pending.
  - delete_record_proposal { kind, id, reason } moves the record to the recycle bin (soft delete); the purge stays manual. The kinds are company, vault document, template and partial only. Contacts, forms, generated documents and tasks are excluded because no soft-delete service exists for them (contact deletedAt is set only by a merge; form and generated archive change the status only).
  - Users: the token's creator id is stored server-side in changes.requestedByUserId. Targeting the creator, targeting the last Admin and granting a role that holds any mcp: permission are refused at proposal time and again at apply time (the agent may not widen its own reach).
  - workspace_setting_proposal allows only the workspace name, firm address and firm UEN (the timezone is a fixed constant, so it is not a setting). No tool exists for MCP tool switches, agent tokens, Score triggers, connectors and secrets, SMTP, backup password or schedule, roles and grants, or sign-in and security settings.
  - start_backup_proposal runs createWorkspaceBackup as the approver (backup:create) and reports a FAILED backup as a failure, not as applied.
- Restore has no tool, ever. No catalogue tool name or description mentions restore or purge, and nothing reachable from registry.ts or applier-registry.ts imports restoreWorkspaceBackup, restore-deleted-item or a purge (test: src/server/mcp/no-restore-reach.test.ts). Restore and purge are solely manual operations by a person.
- Report-back notes: add_task_comment, post_task_report and add_intake_note write no client data.
  They need tasks:update (add_task_comment, post_task_report) or intake:update (add_intake_note), as the person's own role.
  Each is an audit row on the record whose summary starts "Via Score" (for example action INTAKE_NOTE_VIA_SCORE), written by src/server/mcp/report/write-report-note.ts, and it shows in that record's history.
  post_score_reply (kind report, resource mcp, on by default) takes { questionId, answer 1..4000 }: it finds the ScoreJobLink with that id and kind ASK_SCORE in the token's workspace (else NotFound "No such Ask Score question."), refuses an answer with an ID number or secret (assertNoSensitiveText, message about the answer), and stores answer, answeredAt and answeredBy (the token's actor name) on the row; a later call replaces the answer. It needs mcp:read as the creator's role (Ask Score has no permission resource of its own; listScoreJobs reads "ask" with none, and mcp is the resource of the ASK_SCORE trigger settings). It writes an audit row ASK_SCORE_ANSWERED (summary "Score answered a question" or "Score replaced its answer to a question", after {questionId, replaced}) with no answer text; it is not an act tool, so the "Via Score" act prefix does not apply.
- Every tool call writes an audit row (write-mcp-call-audit.ts). list_contacts never matches by ID number for an agent (listContacts, actor agent), so an agent cannot confirm whether a number belongs to a client.
- Read tools by module (all kind "read", switched and scoped like the others, and run as the creator's role): search_companies, get_company, list_contacts, list_client_services (companies, contacts, services); list_deadlines, get_deadline (deadlines); list_tasks, get_task (tasks); list_documents, get_document (vault; get_document returns one document's name, category, status, company, dates and financial summary like a list_documents row, never the file, page text or extracted data; the file name is ID-masked); list_intake_items (intake); list_envelopes, get_envelope (esigning; get_envelope goes through toAgentEnvelope in src/server/mcp/output/to-agent-envelope.ts, so no signer emails or addresses, field positions, file hashes or links); list_forms, list_form_responses (forms; responses are who, when and status only, never answers or uploaded files, at most 100 rows); list_billing_occurrences (billing; at most 100 rows).
- Record id for report-back: every Score trigger body carries recordId (buildTriggerBody; company id, envelope id, intake proposal id, task id) beside ref, title, link and details. ref is a human name, not an id. add_task_comment and post_task_report take taskId (the PIPELINE_STEP recordId; the VAULT_DOCUMENT recordId is a document id for get_document, not a task id) and add_intake_note takes proposalId (the INTAKE_ITEM recordId), so in Score those two triggers map ref to recordId (docs/SCORE-SETUP.md); their payload title then carries the company name.
  The ASK_SCORE recordId is the id of the question's own ScoreJobLink row, and post_score_reply takes it as questionId (docs/SCORE-SETUP.md gives both ways to wire it).
  HAND_COMPANY, OVERDUE_DEADLINES and DECLINED_ENVELOPE have no report-back tool that takes their record, so their report-back stays off (drafts come back as proposals).
- Write tools in FEATURES.md "AI and MCP" that are still missing (none can be built until the module has an applier that applies an accepted proposal, because resources with no applier can only be rejected): propose_record_update (intake; generic proposals exist, but no tool maps a free record update to fields), send_signing_reminder, void_envelope and resend_envelope (esigning; no applier, and these act on clients), send_form_link (forms; no applier, it emails a client), start_pipeline and retry_stage (pipelines; no applier), propose_invoice and waive_billing_occurrence (billing and deadlines; no applier, and close, waive and invoicing change money or filings).
  Of those, generate_document is now an act tool (it makes a draft only), send_signing_reminder is now the act tool remind_signers, send_form_link stays unbuilt, and waive_billing_occurrence is the proposal waive_occurrence_proposal (see "Act tools" and "Newer proposals" above).
  Names already covered under another name: create_task (create_task_proposal), log_interaction (log_communication_proposal), request_documents_from_client (request_documents_proposal).
  Built as proposals with their own appliers (the names differ: the catalogue test forbids an update_ prefix, and write tools end in _proposal): task_status_proposal (update_task_status: pause, resume, cancel or complete; refused if the status or stages moved on), assign_task_proposal (assign_task: owner must be an active member; refused if the owner moved on), mark_deadline_filed_proposal (mark_deadline_filed: proof note only; refused if the deadline is no longer open or its due day moved), company_officer_proposal (update_company_officers: role and/or ended appointment, never an ID number; refused if the officer changed), merge_contacts_proposal (merge_contacts: needs contacts:delete to approve; the proposal stores a snapshot {ids, version}, where version is a hash of the contact rows, emails, phones and company links (merge-contacts-version.ts), and approval is refused if any contact changed or was removed; an agent merge never moves an ID number, so a proposal is refused when the source holds an ID number the master lacks or differs on and the source keeps its number; merges done by a person from Contacts are unchanged).
  Appliers: task-status-applier, task-owner-applier, deadline-filed-applier, company-officer-applier, contact-merge-applier (src/server/intake/appliers), to be registered in applier-registry.ts.
  Not built: send_form_link (createContactFormLink only returns a link and nothing mails it, so no service to apply), add_contact_note (no contact-note service).
  Read tools in FEATURES.md not yet built: get_relationships, list_generated_documents, search_documents, get_document_text, get_intake_diff, export_form_response_pdf, list_pipelines, get_pipeline_run (no agent-safe service view yet).
- Output sanitising: every tool result passes through sanitizeOutput (src/server/mcp/output/sanitize-output.ts) before it leaves.
  Keys that contain encrypted, hash, secret, password or token (any case) are dropped.
  ID numbers (idNumber) and GST registration numbers are masked to their last four characters (maskTail).
  UENs are public registry data and are NOT masked.
  BigInt becomes text and Date becomes an ISO string.
  Error messages shown to an agent come from error-message-for-agent.ts (known application errors only, nothing internal).

## 8f. Score triggers
- Score (the agent-team app) is called from Oakportal through ScoreTrigger rows, one per kind (ASK_SCORE, HAND_COMPANY, OVERDUE_DEADLINES, DECLINED_ENVELOPE, INTAKE_ITEM, PIPELINE_STEP, VAULT_DOCUMENT): the trigger address, a switch and the signing secret, sealed with ENCRYPTION_KEY.
  In Score there are two triggers (owner decision 30 Nov 2026): "Ask Score" (ASK_SCORE) and one shared "Oakportal work" trigger for the six work kinds (SCORE_WORK_KINDS in src/lib/score/trigger-kinds.ts: HAND_COMPANY, OVERDUE_DEADLINES, DECLINED_ENVELOPE, INTAKE_ITEM, PIPELINE_STEP, VAULT_DOCUMENT).
  Shared address: several rows may hold the same address and secret (no uniqueness on the address). Each row keeps its own sealed copy of the secret (own IV). shareWorkTrigger ("Use for all work kinds", mcp:update, Admin, person only) copies one work row's address and secret to the other work rows on the server and switches them on; Ask Score is never read or written; the secret never reaches the browser; each changed row gets a SCORE_TRIGGER_SAVED audit row with no secret (secretChanged: true only); rows that already match are left alone. The address passes the same host rule as a save.
  Body kind: every body carries "kind", a fixed word from SCORE_BODY_KINDS (ask, hand_company, overdue_deadlines, declined_envelope, intake_item, pipeline_step, vault_document), first in the JSON. It is never an ID number. Setup shows the two ready-made Score templates (src/lib/score/score-templates.ts, the same text as docs/SCORE-SETUP.md section 2, checked by a test).
  Each send is recorded as a ScoreJobLink (job id or queue id, status, the question for ASK_SCORE, and for an answered question the answer, answeredAt and answeredBy; migration 20261201150000_score_job_answers, additive and listed in safe-migrations.ts; the answer is treated like the question: a plain text column in the backup, no redaction) and an audit row on the "score" channel (HANDED_TO_SCORE, ASKED_SCORE).
  Ask Score history: Clear (server action clearAskScoreAction) sets ScoreJobLink.hiddenAt on the person's own ASK_SCORE rows that are not hidden yet (migration 20261201160000_ask_score_hidden, additive and listed in safe-migrations.ts) and writes an ASK_SCORE_CLEARED audit row holding the count only; nothing is deleted. The window lists the last 20 not-hidden rows; /score/questions lists all the person's own rows, hidden included (search over question and answer text, 25 a page).
  GET /score/questions/export/markdown and GET /score/questions/export/csv (route handlers, optional ?q= search) check the session with requireCtx, include only createdById = the signed-in person's rows (up to 5,000, newest first) and answer with Content-Disposition attachment (ask-score-yyyy-mm-dd.md or .csv) and Cache-Control no-store; a signed-out request gets 403 JSON and no file. The CSV quotes every field (RFC 4180, CRLF) and prefixes an apostrophe to a cell starting with = + - @ tab or CR.
- Signing: Standard Webhooks v1 (src/lib/score/sign-webhook.ts).
  The whsec_ secret is base64-decoded to the HMAC key; the signature covers "<id>.<timestamp>.<body>" and goes in webhook-id, webhook-timestamp and webhook-signature (v1,<base64>).
  Calls have a timeout, follow no redirects and read at most 64 KB of the answer (readCappedText). webhook-id is derived (deriveWebhookId): a hash of the trigger kind, record id, person and the minute (plus the question for ASK_SCORE), so a double click is one call to Score and kinds that share an address never collide.
- Host rule (assert-score-host.ts): a trigger address may use plain http only on this machine (isHttpsOrLoopback).
  Loopback is allowed for Score only for the literals 127.0.0.1, ::1 and localhost, on port 8740 or a port in SCORE_LOCAL_PORTS (comma list); any other name that resolves to loopback, or other port, is refused.
  Any other address must pass the connector host rule (resolveAllowedHost, kind http), checked by IP.
  The host is resolved once and the call connects to that vetted address (createPinnedFetch: node http/https with a fixed lookup; the URL keeps the name for Host and TLS), so DNS rebinding cannot change the target.
  Other connectors never gain loopback.
  Remote Score (https on the LAN): an https origin listed in SCORE_TRIGGER_ORIGINS (exact origins, parseScoreOrigin) may resolve to a private address (RFC1918 or ULA); loopback, link-local (so IPv4 metadata), unspecified, multicast, IPv4-mapped addresses and the cloud IPv6 metadata address fd00:ec2::254 (isCloudMetadataAddress; not a complete list of clouds) stay refused, and http never gets this. For a call to a listed origin only, createPinnedFetch adds the CA in SCORE_CA_FILE (read once, so a replaced CA needs a restart) to Node's default trust store (tls.getCACertificates("default") when available, else the bundled roots) with certificate and name checks on (buildScoreTlsOptions); an unreadable file, or a certificate that is not trusted (isScoreTlsError), returns reason "blocked". saveScoreTrigger skips the host check when the address is unchanged or the trigger is being switched off. saveScoreTrigger applies the same host rule to an address written as an IP.
- Secret re-entry: saveScoreTrigger needs mcp:update (Admin).
  A blank secret keeps the saved one only while the address is unchanged; changing the address requires the secret to be typed again, so a saved secret is never sent to a new address.
  A new secret is checked (whsec_, decodes) before it is sealed.
  The secret is write-only: never returned, logged or audited.
- Redacted list: listScoreTriggers (mcp:read) returns kind, label, address, switch, last call time and status per kind; never the secret or anything derived from it. lastStatus holds only started, queued, a short code (a-z and underscore) or "unexpected";
  Score's own error text is never stored (scoreFailureCode maps to known codes). listScoreJobs with no resource returns only jobs on records the person may read.
- Who may send: only a signed-in person (actor "person"); agents, Score itself and system work are refused (assertScorePerson).
  The trigger must be switched on.
  The hand-to-Score button shows only then, and only to a person who can read the records.
  Each hand-over builds its payload through the existing service for that record (so its own read permission applies);
  Ask Score needs companies:read only when a company is open.
- ASK_SCORE flow: the Ask Score window posts the question, the page path, the page title and the open company id to askScoreAction.
  The server makes the question's id first (newId), sends Score a body with the question, the path and title, the company name (never its id) and recordId = that question id, then creates the ScoreJobLink with that same id once Score has taken the call (a failed send still leaves no row).
  Score answers in its own window and may also post the answer back with post_score_reply; drafts return as proposals for a person to approve.
  The window loads the person's own latest ten questions (listAskScoreTurns, through listAskScoreAction) when it opens, after each send and on its Refresh control (no polling), and shows an answer as Markdown (tables included, through ScoreMarkdown, never raw HTML) under its question with "Answered by Score · <time>"; an unanswered question keeps the status note.
  Questions and their answers are shown only to the person who asked them (createdById, as in listScoreJobs).
- Score's connection and act tools: connectScore snapshots the switched-on tools into the token's scopes at connect time. Act tools start off, so Score gets one only after an Admin switches it on in Setup > MCP and agents and then reconnects Score (docs/SCORE-SETUP.md). Triggers themselves are unchanged and still hand over no more than a reference.
- No ID numbers in bodies: buildTriggerBody sends only the kind word, a reference, title, link and short detail lines, clipped, and refuses NRIC/FIN-shaped text and any whsec_ string.

## 8g. Vault financial extraction
- What it is: a vault document that is an invoice, receipt or bill can have one financial reading (VaultFinancialExtraction with VaultExtractionLine rows, src/server/vault/financial).
  It is read by the AI connector (extractFinancialDocument, purpose "vault-financial-extraction", needs vault:update), or typed by hand, then reviewed and approved by a person.
  A BizFile (sub-category BIZFILE) is not read this way; it keeps its own extraction in the intake inbox.
- ID numbers never reach the AI: maskFinancialInput masks NRIC and FIN shaped numbers in the page text and in the person's extra context before anything is sent. A document with no page text (a scan) is not sent; staff type the details.
- Money is whole cents: stored as BigInt cents (quantity is Decimal(14,4)), carried to the browser as text so nothing loses precision, and parsed from text such as "1,234.50" only by parseMoneyToCents. No floating point money anywhere.
- Totals check (checkFinancialTotals): each line amount against quantity times unit price (one cent tolerance), the lines against the subtotal, and subtotal plus tax against the total.
  Differences are stored as flags (LINE_AMOUNT_MISMATCH, LINES_NOT_SUBTOTAL, TOTAL_MISMATCH with the difference in cents) and shown in the review form; the check runs again on every save.
- Review flow: EXTRACTED (read by AI) then IN_REVIEW (a person saved changes) then APPROVED.
  The vault list shows these as the Extracted, In review and Approved pills.
  Saving needs vault:update; approving needs vault:approve, the total must be present, and a reading with flags is approved only with acknowledgeFlags set on purpose.
  An approved reading cannot be changed or read again.
  Saving and approving write an audit row (FINANCIAL_UPDATED, FINANCIAL_APPROVED) with the before and after values.
- Agents propose, people decide: an agent's save or approval becomes a PENDING proposal on resource "vault" (changes.op "financialUpdate" with the patch, or "financialApprove" with acknowledgeFlags). vault-financial-applier (wholeResource "vault") applies it when a person with intake approve approves it, by calling the same two services with that person's ctx, so the approver needs vault:update or vault:approve too; the audit row names the person.
  A failure leaves the proposal pending.
- Upload options: uploadFinancialDocuments takes aiMode (AI or NONE), the model (must be enabled on the AI connector), extra context, and merge into one PDF (PDF, PNG and JPEG only, merged with pdf-lib).
  Each file still goes through uploadVaultDocument and its checks.
  An AI failure never undoes an upload; the file row says what happened.
  With NONE nothing is sent to the AI.
- Providers: only OpenRouter works today (getAiProvider). Anthropic and OpenAI show in Setup > Connectors as disabled options with the note "not available yet"; a provider is added with an adapter in src/lib/ai and its option enabled.

## 8h. Oakcloud import
- Flag: the import is on by default and off only when OAKCLOUD_IMPORT_ENABLED is exactly "false", the off switch for after the switch-over (src/lib/env/oakcloud-import-enabled.ts).
  OAKCLOUD_IMPORT_MAX_BYTES (default 50 GB) caps the file size (src/lib/env/oakcloud-import-max-bytes.ts).
  Both are documented in .env.example and checked by validateEnv.
- Permission: every service calls assertOakcloudImportAccess(ctx) first: not switched off, a signed-in person (actor "person", channel "portal") and backup:update. The page at /setup/backup/import is linked from Setup > Backup only when the flag is on.
- Streamed upload: POST /setup/backup/import/upload is excluded from the middleware matcher (no body buffering).
  It checks same-origin, the session and a declared Content-Length within the limit, then streams the body to STORAGE_PATH/imports through a guard that checks the OAKBAK01 magic, the size and the SHA-256 while writing; a failed part file is deleted.
  A large file can instead be copied into that folder by hand and picked.
  The staff process raises server.requestTimeout to 4 hours (server.mjs); the public process keeps Node's defaults.
- Password: the backup password is typed for each preview and each import, used for that one run and never stored, logged, audited, put in a report or kept in the database.
- One run at a time: a preview or an import takes a Postgres advisory lock held on one pinned connection; a second request is refused as busy.
  A run that crashed is marked FAILED by mark-stale-imports-failed.
  IMPORT needs a finished preview with no blockers and the typed word IMPORT.
- Schema check: before any write the engine compares the backup's recorded Oakcloud migrations and column types with the ones Oakportal knows (check-oakcloud-schema.ts); an unknown or missing migration blocks the import.
- Install-wide record: OakcloudImport has no workspaceId and is not in business-models.ts.
  It holds the stored file, status, progress and the report (counts and reasons only, no ID numbers, secrets or password). src/server/migration-import/** is the one sanctioned raw-client folder for it; audit rows go through writeAudit with the person's ctx.
- Workspaces: every workspace in the backup is created (or found) with the source workspace id as its id, so a second run finds the same workspaces and writes nothing twice; each is verified after import and the result is shown in the report.

## 8i. Security headers
- Set in next.config.ts (headers(), poweredByHeader: false) for both processes, on every path including the public file and download routes (which keep their own Content-Disposition).
- Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' (no 'unsafe-eval' in production; dev adds it, and ws:/wss: in connect-src, for hot reload; the staff surface, not the public one, adds 'wasm-unsafe-eval' so the Word editor of generated documents can run its WebAssembly text shaper); style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: (signature canvas, previews; https lets a form's own image blocks and images in its content show, on both surfaces); font-src 'self'; connect-src 'self'; worker-src 'self' blob: (pdf.js); frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'.
  'wasm-unsafe-eval' is accepted on the whole staff surface, not only the edit page: moving between staff pages in the browser keeps the first document's policy, so a page-only header would leave the editor blocked. It allows compiling WebAssembly, not eval of JavaScript.
  Scripts stay 'unsafe-inline' because a per-request nonce would force every page to render dynamically; revisit if that cost is accepted.
  Do not add external origins without a reason written here.
  Checked on a production build with Chromium and playwright: the pdf.js viewers of the vault document and generated document pages draw their pages, the browser's own PDF viewer opens the vault and generated file routes inline, and no CSP violation is reported. pdfjs-dist 6.5 has no eval option and the app sets no wasmUrl, so pdf.js needs neither 'unsafe-eval' nor 'wasm-unsafe-eval'; an image-heavy PDF (JPX, JBIG2 or ICC colour) would need wasmUrl and 'wasm-unsafe-eval' together, and has not been tried.
- Referrer-Policy: no-referrer on the public surface (signing, form and request pages carry secret tokens in the URL), same-origin on staff.
  X-Content-Type-Options: nosniff.
  X-Frame-Options: DENY.
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=().
  Cross-Origin-Opener-Policy: same-origin on both surfaces, sent only when the deployment is secure (the same rule as HSTS), because browsers ignore it on plain HTTP and log an error.
  Cross-Origin-Resource-Policy: same-origin on the public surface (its pages and files are never read by another site).
- Strict-Transport-Security (max-age one year, includeSubDomains) follows the same rule as the Secure flag on cookies, one predicate (src/lib/http/secure-from-env.ts, used by isCookieSecure and by the header builder): COOKIE_SECURE=true, or COOKIE_SECURE empty and APP_URL starting with https://.
  COOKIE_SECURE=false turns both off. includeSubDomains means no plain-HTTP sub-host may sit under the portal host.
- Build-time inputs: next.config.ts runs headers() once, during `next build`, and the result is written to the build.
  APP_SURFACE, COOKIE_SECURE and APP_URL must therefore be set in the environment of the build (the deploy .env), not only at `npm start`.
  The build logs what it saw (surface, HSTS on or off and why) through src/lib/http/check-build-inputs.ts and stops when APP_SURFACE is neither staff, public nor empty. docs/DEPLOY.md says how to build each process.

## 8j. Work: pipeline stage types
- A task stage has an actionType; besides the earlier types (Manual, Company profile, Document generation, E-signing) there are six run types, each with its own service in src/server/tasks/stages: FORM_REQUEST (send-stage-form), DOCUMENT_REQUEST (send-stage-document-request), APPROVAL (decide-stage-approval), CREATE_SERVICE (create-stage-service), WAIT_UNTIL (advance-wait-until-stages, by the task-stages-advance job) and AGENT_STEP (hand-stage-to-score).
  The record a stage started is kept in TaskStage.linkedRecordId.
  Starting one needs tasks:update and a signed-in person (assertStageRunPerson); agents are refused, never turned into a proposal.
- Form and Document request stages complete by themselves when the client answers (sync-linked-stages).
  Wait until completes on a fixed date or the task due date plus an offset.
  Approval: the named approver (a member or a role) approves or rejects with a note; only an approval completes it, and a person always decides.
  An approve records the decision and completes the stage in one transaction under the approver's own ctx (completeTaskStageInTx), and the decision is a conditional update that refuses a closed stage, so a reject racing an approve can never re-open it.
  An Approval stage is always required: publishing refuses an optional one, tasks seeded from an older version treat it as required, and Complete task refuses while an approval is undecided (nextTaskStatus).
  Publishing also checks that the named member or role holds tasks:update, so the approver can act.
  A person with tasks:approve may "Decide as manager" (asManager) when someone else is named, for example after the approver left; that writes a TASK_STAGE_DECIDED_AS_MANAGER audit row.
- Starting a stage action (send the form, send the request, hand to Score, create the service) first claims the stage with a conditional update that sets linkedRecordId to "pending:<stageId>" (withStageClaim); a second click at the same moment is refused, the claim is released when the action fails, and a claim older than five minutes is taken over.
  Create service also takes an advisory lock per company and variant inside assignServiceVariant (the existing-service check runs again under it).
  Linking a service the company already has needs services:read; creating one needs services:create. completeTaskStage closes a stage with a conditional update, so two completions of one stage never both succeed. autoCompleteStage is told the stage type it expects and completes no other type.
- Publish checks the form is published and the service variant is active. The Agent step setting "What Score should do" is sent as the first detail line of the pipeline trigger.
- Agents propose; they never change records directly. post_task_report with outcome DONE does not complete an Agent step stage: it records the report on the stage (recordAgentStageReport: decidedByName, decidedAt and the report text in decisionNote, cut to 1000 characters; the stage card shows "Score reported done" and the report) and a person confirms with "Confirm and complete" (confirmAgentStageReport), which needs tasks:update, sends back the time of the report it was shown (a newer report is refused), and completes the stage and writes TASK_STAGE_AGENT_REPORT_CONFIRMED in one transaction.
  A report is recorded only on an Agent step that was handed to Score.
  Other outcomes change nothing on the stage.

## 9. UI
- Look, layout and behaviour follow the approved mockup: /home/raven/oaktree/oakportal/prototype-v14/index.html (open it in a browser with #route). Copy token values from its CSS; do not invent new ones.
- Rules from WORKPLAN.md §1.2–1.4 (see docs/PROJECT-NOTES.md) apply: no scrolling inside pages, cards never touch, pills never shrink, wide main column, every screen works at 1440/768/390 px.


## Search input
- Every Prisma `contains` / `startsWith` / `endsWith` (and raw LIKE/ILIKE) built from user-typed text goes through `escapeLike` (src/lib/db/escape-like.ts), so `%`, `_` and `\\` match literally. ID numbers are never matched by search.
