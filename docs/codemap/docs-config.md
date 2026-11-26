# Docs and root config

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## (root)
.env.example — Documented environment keys with placeholder values (copy to .env)
.gitignore — Git ignore rules (node_modules, .next, env files, generated client, test output)
README.md — Project intro, run commands, links

## docs
docs/CHECKS.md — What npm run check and check:screens do
docs/CODEMAP.md — Index of the code map and the rules for keeping it up to date
docs/CONTRACTS.md — Fixed rules every module follows

## docs/codemap
docs/codemap/app.md — Code map for src/app (routes, layouts, server actions)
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
vitest.config.mts — See Tests

## docs/codemap
docs/codemap/app-work.md — Code map for src/app/(staff) tasks, pipelines, deadlines, services, setup and shared files
docs/codemap/server-work.md — Code map for the Phase 2 services in src/server
