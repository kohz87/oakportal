# Checks

## npm run check

Runs these six checks side by side (scripts/check.mjs; each has its own log in tests/output/check/, and the last lines of a failed one are printed). The old one-after-another chain is `npm run check:serial`, which stops at the first failure. See docs/PERFORMANCE.md.

- npm run typecheck: tsc --noEmit with strict TypeScript.
- npm run lint: ESLint on src.
- npm run test: Vitest unit and integration tests (src and tests), with TZ set to Asia/Singapore.
- npm run check:lines: fails if any source file in src, prisma, scripts or tests has more than 450 lines of code. Blank and comment-only lines do not count.
- npm run check:one-function: see below.
- npm run check:codemap: see below.

The production build is separate: npm run check:build (runs npm run build).

ESLint also enforces that the raw database client (src/lib/db/client) is imported only from the files and folders in the no-restricted-imports override of eslint.config.mjs (docs/CONTRACTS.md section 2). That file is the only accurate list; run `node scripts/list-raw-client-files.mjs` to print it. Today it covers src/lib/{auth,permissions,workspace,audit,db,backup}, src/server/{auth,admin-identity,migration-import}, prisma, tests, six job files that read install-wide tables, and eight single-file lookups for public links and MCP tokens.

## npm run check:one-function

Fails when a source file in src, prisma, scripts or tests declares more than one top-level function, class or arrow/function-expression value (React components included). It skips *.test.ts, *.d.ts, src/app/**/route.ts, src/generated and prisma/migrations. Files listed in scripts/one-function-exceptions.json (each with a "file" and a "reason") are skipped.

## npm run check:codemap

Compares docs/CODEMAP.md and docs/codemap/*.md with the files tracked in git. Fails when a tracked file is not mentioned in a map, or a map names a path that does not exist.

## npm run check:screens

Visits every path listed in scripts/screen-paths.json at widths 1440, 768 and 390 px, and fails when a screen:

- returns an HTTP error status;
- scrolls sideways (document scrollWidth above clientWidth);
- has no h1;
- has a .pill or .btn element whose content is squashed (scrollWidth above clientWidth);
- has an element inside main that scrolls on its own. Elements inside .spanel, .sp-body or .modal are allowed;
- logs a console error or an uncaught page error.

It needs the dev server running first, in another terminal:

    npm run dev

Options (environment variables):

- BASE_URL: the server to check (default http://localhost:3100).
- OAK_CHROME: path to a Chromium binary, if Playwright's bundled one is not installed.
- CHECK_EMAIL and CHECK_PASSWORD: when both are set, the script signs in on /login before the visits of signed-in paths.
- PUBLIC_URL: the public process (for example http://localhost:3443). Paths marked "public" in scripts/screen-paths.json (/verify, /s, /f, /r) only exist on the public surface and are skipped unless this is set.

Entries in scripts/screen-paths.json are either a string (visited signed in) or an object { "path", "signedOut", "public" }. A path with "signedOut": true is visited in a fresh browser context with no session (login, forgot, reset and change-password pages, and the public pages).

To check only some paths, pass them as arguments:

    node scripts/check-screens.mjs /companies /setup/users

Dynamic segments such as [id] are resolved at run time, after sign-in (scripts/lib/screens/resolve-ids.mjs). The script opens each list page and takes the id from the first record link:

- companies: /companies?q=<UEN of the first company in prisma/seed-data/crm/companies-data.ts>
- contacts: /contacts?q=<email of the first contact in prisma/seed-data/crm/contacts-data.ts>
- tasks: /tasks (first row link); pipelines: /pipelines (first card link); rules: /setup/rules (first row link)

If a list has no matching link (or the script is not signed in), it falls back to CHECK_COMPANY_ID, CHECK_CONTACT_ID, CHECK_TASK_ID, CHECK_PIPELINE_ID or CHECK_RULE_ID. A segment with no id at all is visited as "sample", so that page reports not found. Other dynamic segments always use "sample". No ids are hard-coded.

Every visit also runs axe-core (injected from node_modules/axe-core/axe.min.js, scripts/lib/screens/run-axe.mjs). Violations with impact serious or critical fail the screen; minor and moderate ones are listed under axeWarnings in the summary and do not change the exit code. Set CHECK_AXE=0 to skip the axe run.

Screenshots are saved to tests/output/screens/<width>/<path>.png.

## Ports and surfaces

- npm run dev and npm run start use PORT (default 3100); the public scripts use PUBLIC_PORT (default 3443). Both bind to BIND_HOST (default 0.0.0.0).
- The public process builds into .next-public, the staff process into .next, so they never share a build folder.
