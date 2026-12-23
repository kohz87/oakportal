# Performance

Workloads, how to measure them, and what changed. Numbers are medians of at least 3 runs taken back to back on a shared machine (14 cores) with a load average of about 15, so absolute times are higher than on an idle machine; compare only the pairs.

## 1. The developer gate: npm run check

| Workload | Before | After |
|---|---|---|
| Any vitest run, end of run (try `npx vitest run src/lib/sort`) | 10.8 s, of which 10 s was the hang "close timed out after 10000ms" | 0.84 s (x13) |
| Full vitest run (1332 files, 5.5k tests), wall | 112.6 s (runs 114.6, 112.6, 108.9) | 71.6 s (runs 68.6, 71.6, 72.4) (x1.6) |
| Full vitest run, CPU (user) | 795 s | 473 s (x1.7) |
| `npx vitest run src` (1014 unit test files), wall | 35 to 42 s | 11 to 15 s (x3); CPU 180 s down to 90 s |
| Typecheck (tsc), cold / warm | 19.8 s / 3.5 s | same; it was already incremental (tsconfig.tsbuildinfo, git-ignored). A fresh checkout is the cold case |
| Lint (eslint), cold / warm | 15 to 19 s / the same | 15 to 19 s / 1.1 s (x15 warm, cache in tests/output/eslint-cache) |
| npm run check, cold (CI), wall | 149 s on an idle machine (sum of the steps) | 78 s under load 15 (steps side by side; the tests set the time) |
| npm run check, warm, wall | not cached | 75.5 s under load 15: typecheck 4.3 s, lint 1.3 s, tests 75.4 s |

How to measure: `time npx vitest run` (read "user" for CPU), `npm run check > tests/output/gate.txt 2>&1` (per-step seconds are printed; each step's log is in tests/output/check/). For a back-to-back comparison, run the old and the new setup alternately and compare the pairs, not runs hours apart.

What changed:

- **The 10 s hang.** tests/global-setup.ts cleans old test workspaces after every run. It used the app's shared database client, whose idle pg connections stay open for 10 s (the pg default), so Vitest waited 10 s to close. It now uses its own small pool and ends it.
- **Password hashing in tests.** bcrypt cost 12 in pure JavaScript costs about 0.3 s a hash, and tests hash hundreds of times. Under Vitest (NODE_ENV "test") hashPassword uses cost 4; the app and the seed keep 12. A test that checks the real cost (the Argon2-to-bcrypt upgrade in tests/integration/auth.test.ts) sets OAKPORTAL_FULL_PASSWORD_COST=1.
- **A test database that grew without bound.** Test users are install-wide, so purging old test workspaces never removed them: the shared test database held 191,593 users (seq scans read 236 million rows). The teardown now also removes test users (user-<hex>@example.test) older than two hours that belong to no workspace (tests/integration/helpers/purge-old-test-users.ts). The first run after this change removed 188,000 of them; later runs find a handful.
- **Unit tests share workers.** Loading the app's modules is most of what a unit test costs (one function per file means hundreds of tiny modules per test). vitest.config.mts now has two projects. The "shared-worker" project (isolate: false) runs the 778 unit tests under src that cannot leak state: scripts/vitest/shared-worker-tests.mjs picks .ts files that never mock a module, stub a global or the clock, spy, touch process.env or the database client, use the DOM or call fetch. Every other test, including all integration tests, keeps a fresh worker per file. Checked with file-order shuffles (seeds 11 to 14): no failure. Integration tests were tried with isolate: false too: dozens failed (shared clock and module state), so they stay isolated.
- **npm run check runs its steps side by side** (scripts/check.mjs) instead of one after another; a cold run (CI) checks exactly the same things. The old chain is kept as `npm run check:serial`.
- **eslint cache** (`--cache --cache-strategy content`), so warm lint is about 1 s. The cache is keyed on file content and the ESLint config, so a changed rule or file is always checked.

Tried and dropped: `pool: "threads"` (14 percent less CPU but slower wall under load, one extra flaky file), Vitest's `experimental.fsModuleCache` (no change: the cost is evaluating modules, not transforming them), `pool: "vmThreads"` (failures).

Where the rest goes: each integration test file evaluates the generated Prisma client (src/generated/prisma/internal/class.ts is 2.5 MB; about 160 ms a file, around 70 CPU seconds in all). That file is generator output and the generator settings are part of the schema, so it was left alone.

### Known failures that are not caused by this work

Five test files under tests/migration and tests/integration/oakcloud-import.test.ts fail in a fresh worktree because the generated import fixture (scripts/migration/fixture/.tmp/uploads) does not exist there. They fail the same way on the unchanged code. tests/integration/deadline-regeneration.test.ts failed once under heavy load on a count of 119 against 118 and passes alone.

## 2. The app

Measured on a production build (`npm run build`, then `PORT=3110 npm run start`) against the demo database, signed in as a demo user, with curl and the session cookie: time to first byte and total time, median of 7 requests after a warm-up. Query counts come from the Postgres statistics (xact_commit delta per request) and from counting Bind messages on the database socket.

Every staff page was already between 14 and 40 ms on the demo data. The common cost is the shell (about 30 queries on every page: session, membership, permissions, dock badges, notifications). One page had a real N+1:

| Page | Before | After |
|---|---|---|
| /pipelines, total time (median) | 50 ms | 28 ms (x1.8) |
| /pipelines, queries per request | 208 | 60 (x3.5) |
| /pipelines, rows read | 20,001 | 7,221 |

The pipelines page asked for the detail and the health of each of the 19 pipelines separately (about seven queries each). It now makes three batched reads for all cards: getPipelinesHealth (src/server/pipelines/get-pipelines-health.ts; one query each for versions, limits, open tasks, open stages and finished stages, plus one small stage-name query per pipeline because names cannot be grouped across pipelines) and listLiveStages. The single-pipeline getPipelineHealth had no caller left and was removed; tests/integration/pipelines-health-batched.test.ts checks that a batch gives each pipeline the same numbers as asking for it alone, and keeps the query count from growing with the number of pipelines.

Other pages, queries per request before (demo data): / 74, /companies 44, a company 105, /deadlines 80, /tasks board 50, everything else 30 to 50. Most of those are count queries for tabs and badges, not N+1; they do not grow with the data. No index was added: the demo tables are tiny, so EXPLAIN ANALYZE shows no measurable gain, and a migration needs a measured win. The next candidate is combining the dock badge counts (about 14 count queries in every page's layout) into fewer statements.

Payload sizes seen: /communication 275 KB, /companies 154 KB, /tasks board 180 KB, /services 178 KB.

### Generate documents, opening "Fill in and edit" (2026-12-23)

From the press on Next until the document can be typed in, in Chrome with the real server functions and database but without Next's own request handling or a network, load average about 8 (4 runs each). Documents of 120 paragraphs, 240 fields each.

| Batch | Time |
|---|---|
| 1 document | 117 to 123 ms |
| 10 documents (5 companies) | 111 to 131 ms |
| 100 documents (25 companies) | 162 to 188 ms |

It hardly grows because only the documents of the company on the screen are read, in one request; another company takes 70 to 84 ms when it is first chosen. An answer is in the page within 30 ms.

## 3. Production build

npm run build took 57 s to 89 s under load (82 s on an idle machine before). Not changed.
