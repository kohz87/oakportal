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
docs/UI-PATTERNS.md — round-4 rule, MoreMenu, workspace switcher, palette, company-name and nav notes
docs/SCORE-SETUP.md — Setup guide for the six Score triggers, the report-back tools and the MCP connection

## docs/codemap
docs/codemap/app.md — lines for the two new files and the updated descriptions."}],"container":null,"stop_reason":"end_turn","stop_sequence":null,"stop_details":null,"usage":{"input_tokens":2,"cache_creation_input_tokens":765,"cache_read_input_tokens":180772,"output_tokens":2446,"output_tokens_details":{"thinking_tokens":0},"server_tool_use":{"web_search_requests":0,"web_fetch_requests":0},"service_tier":"standard","cache_creation":{"ephemeral_1h_input_tokens":0,"ephemeral_5m_input_tokens":765},"inference_geo":"global","iterations":[{"input_tokens":2,"output_tokens":2446,"cache_read_input_tokens":180772,"cache_creation_input_tokens":765,"cache_creation":{"ephemeral_5m_input_tokens":765,"ephemeral_1h_input_tokens":0},"type":"message"}],"speed":"standard","fallback_credit":null},"input_transformations":[],"diagnostics":null,"context_management":null},"serverClassifierRequest":"cc8ceadd-b296-4b97-bef8-9fd174a03848","apiBlockIndex":0,"requestId":"req_011ChStkBCyBZpmFUFogDBCr","requestRef":"835bbbed-db7a-49f8-b8ae-6a5fa0d4ed6f","requestedModel":"claude-sonnet-5-5","promptCacheRequested":"5m","attributionAgent":"general-purpose","type":"assistant","uuid":"e67026e1-307a-4585-8c2f-16fa5c634453","timestamp":"2026-11-27T05:38:00.454Z","advisorModel":"claude-fable-5-2","effort":"medium","perTurnEffort":"medium","madeBy":"model","userType":"external","entrypoint":"cli","cwd":"/home/raven/oaktree/oakportal/app","sessionId":"c8a12f32-349e-485e-81f0-2fee725184c5","version":"2.1.332","gitBranch":"HEAD","slug":"glittery-wobbling-wave-of-c8a12f32-349e-485e-81f0-2fee725184c5","dataFlowOn":true}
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
