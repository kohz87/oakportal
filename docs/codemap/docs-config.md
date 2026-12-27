# Docs and root config

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## (root)
.env.example — Documented environment keys with placeholder values (copy to .env)
.gitignore — Git ignore rules (node_modules, .next, env files, generated client, test output)
README.md — Project intro, run commands, links

## docs
docs/CHECKS.md — What npm run check and check:screens do
docs/PERFORMANCE.md — Speed workloads, how to measure them, before and after numbers, and what changed
docs/CODEMAP.md — Index of the code map and the rules for keeping it up to date
docs/CONTRACTS.md — Fixed rules every module follows
docs/UI-PATTERNS.md — round-4 rule, MoreMenu, ValueMenu, workspace switcher, palette, company-name and nav notes, public form inputs and the Rules tab
docs/SCORE-SETUP.md — Setup guide for the six Score triggers, the report-back tools and the MCP connection
docs/MICROSOFT-365-SETUP.md — Owner's setup guide for the Microsoft 365 connector: app registration, Exchange RBAC for one shared mailbox, Sites.Selected, sign-in, and what Oakportal stores

## docs/codemap
docs/codemap/app.md — Code map for src/app (routes, layouts, server actions)
docs/codemap/automations.md — Code map for the automation module
docs/codemap/components.md — Code map for src/components and src/styles
docs/codemap/database.md — Code map for prisma (schema, seed)
docs/codemap/docs-config.md — Code map for docs and root config files
docs/codemap/lib.md — Code map for src/lib and the src root files
docs/codemap/server.md — Code map for src/server (services)
docs/codemap/tests-scripts.md — Code map for tests and scripts

## (root)
eslint.config.mjs — ESLint: next/core-web-vitals and next/typescript
next.config.ts — Next.js config (defaults)
package.json — start scripts run `server.mjs`; `@pdf-lib/upng` pinned to 1.0.1.
prisma.config.ts — See Database
tsconfig.json — Strict TypeScript, "@" path alias
tsconfig.build.json — What a build type-checks: the app without its tests
vitest.config.mts — See Tests

## docs/codemap
docs/codemap/app-work.md — Code map for src/app/(staff) tasks, pipelines, deadlines, services, setup and shared files
docs/codemap/server-work.md — Code map for the work services in src/server (tasks, pipelines, deadlines, client services, calendar, catalog, rules)

## docs/migration
docs/migration/FIXTURE.md — Migration fixture (oakcloud_fixture)
docs/migration/MAPPING.md — Oakcloud to Oakportal data mapping
docs/migration/README.md — Oakcloud to Oakportal migration mapping
docs/migration/columns-01.md — Migration column mapping, part 1 of 8
docs/migration/columns-02.md — Migration column mapping, part 2 of 8
docs/migration/columns-03.md — Migration column mapping, part 3 of 8
docs/migration/columns-04.md — Migration column mapping, part 4 of 8
docs/migration/columns-05.md — Migration column mapping, part 5 of 8
docs/migration/columns-06.md — Migration column mapping, part 6 of 8
docs/migration/columns-07.md — Migration column mapping, part 7 of 8
docs/migration/columns-08.md — Migration column mapping, part 8 of 8
docs/migration/dropped.md — Dropped and gap models and fields
docs/INSTALL.md — Fresh-install guide from clean checkout to first sign-in and Oakcloud import
docs/DEPLOY.md — How to build and start the staff and public processes; the security headers are fixed at build time and which env values the build needs
docs/PROJECT-NOTES.md — In-repo pointer to the plan, decision log and handover, plus the decisions that affect code and the npm audit assessment
docs/bugs/fixed-bugs-1.md — Every bug fixed in commits 1 to 67, one line each, with the test that pins it or why it cannot be tested
docs/bugs/fixed-bugs-2.md — Bugs fixed from commit 68 of main on, tester feedback included, and the test that pins each one
docs/INVARIANTS.md — Rules the code assumes, how each was checked, and the counterexamples found
