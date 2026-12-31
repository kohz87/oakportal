# Project notes: plan, decisions and what they mean for code

The plan and the decision log are not in this repository. They sit one folder above it, in /home/raven/oaktree/oakportal, which is not a git repository:

- /home/raven/oaktree/oakportal/WORKPLAN.md: the rules, the order of work and the task list. Where another document disagrees with it, it wins.
- /home/raven/oaktree/oakportal/DECISIONS.md: the dated decision log (about 170 KB). Newest entries at the bottom.
- /home/raven/oaktree/oakportal/HANDOVER.md: status at hand-over, open steps, known gaps.
- /home/raven/oaktree/oakportal/FEATURES.md, COMPARISON.md, PARITY.md: what each module does and the Oakcloud parity list.
- /home/raven/oaktree/oakportal/prototype-v14/index.html: the approved mockup (V14); docs/CONTRACTS.md section 9 points to it.

A clone of this repository does not contain them. Do not move them without telling the owner; copy the parts you need into docs/ when a rule must outlive the parent folder. This file is the in-repository summary.

## Decisions that affect code

Product and data
- Every business table has workspaceId and every query is scoped (getScopedDb). Identity tables are global and may use the raw client only where eslint.config.mjs allows it (docs/CONTRACTS.md section 2).
- Agents, Score, BizFile extraction, form answers and emails only propose; a person approves. Services return the applied value or { kind: "proposed", proposalId } (CONTRACTS section 5).
- ID numbers are stored encrypted, masked on display (decided 27 Nov 20:36: ID numbers inside imported JSON are stored as they are and masked on display), and revealing one is audited.
- Money is BigInt cents; the time zone is Asia/Singapore everywhere.
- Oakcloud holds real client data. Sample data, tests, screenshots and docs use made-up names only (Kopi Lane Holdings, Harbourline Logistics, Mei Ling Tan).
- Data comes from Oakcloud through its password-protected backup file (Setup > Backup > Import from Oakcloud), never by reading its database. Port 5433 (Oakcloud) is never touched; Oakportal uses 5434.

Features deferred by decision (they show as disabled DeferredControl buttons where the mockup places them)
- ACRA sync, MAS rate sync, mailbox ingestion and SharePoint filing. The Sentroweb check is built (31 Dec): an Admin runs it from the Screening tab. Restore over live data, CSV export and DOCX download were deferred first and built on 27 and 28 Nov.
- The code behind these connectors is kept but not wired to a screen yet: src/lib/mail/queue-mail.ts and send-queued-mail.ts and src/server/billing/tiered/* (if still present). On 2026-12-07 the owner decided to remove the unwired SharePoint upload client, the exchange-rate conversion chain and MAS rate sync, and the company write services for charges, notes, former names, officer and shareholder edits and share capital (git history keeps them). The row actions on company pages are a recorded difference from the mockup. npm run check:reachable now fails on code that nothing reaches.

Engineering rules
- No source file over 450 lines of code; one function or component per file (scripts/check-one-function.mjs; exceptions in scripts/one-function-exceptions.json).
- The code map (docs/CODEMAP.md and docs/codemap/*.md) is updated in the same change as the code.
- There is no CI and no git remote. npm run check is the gate: typecheck, lint, tests, line limit, one-function check, code map. Nothing is pushed.
- Vitest 4 (Vitest 5 conflicts with the Node 24 types pin). Node 24 only.
- Schema changes are additive only (a new enum value or a nullable column), so older backups stay restorable; each new migration is added to src/lib/backup/restore/safe-migrations.ts with a test. Migration folders are dated ahead of the real clock on purpose; name a new one after the newest folder.
- Prisma schema is split into prisma/schema/*.prisma (a multi-file schema).
- Separate databases: oakportal (app), oakportal_test (tests). Tests never write to ./storage.

## Dependency audit (recorded 28 Nov 2026)

`npm audit --omit=dev` reports 5 advisories (4 high). They come through next 15.5.29 (a bundled postcss) and prisma 7.10 (@prisma/config, which pulls in effect). Both fixes are major upgrades, so nothing was forced.

Assessment: the postcss advisory concerns CSS parsed at build time from our own style files, not from user input; the effect advisory concerns the Prisma configuration loader, which runs from prisma.config.ts at generate and migrate time on the server, not inside a request. Neither was traced through the code in depth. Plan: move to the Next.js and Prisma releases that patch them when they are available (Next 16 is the planned next major) and re-run the audit then. Until then `npm ci` (not `npm install`) is used for updates so package-lock.json decides the versions.

## Where to look next

- docs/CONTRACTS.md: the rules every module follows.
- docs/CHECKS.md: what npm run check and the screen check do.
- docs/DEPLOY.md and docs/INSTALL.md: running and updating an install.
- docs/migration/: the Oakcloud import mapping and runbook.
