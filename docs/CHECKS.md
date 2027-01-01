# Checks

## npm run check

Runs these seven checks side by side on a machine with 8 or more cores, and one after another (all of them, reporting every failure) on a smaller one such as the CI runner or with CHECK_SERIAL=1 (scripts/check.mjs; each has its own log in tests/output/check/, and the last lines of a failed one are printed). The old one-after-another chain is `npm run check:serial`, which stops at the first failure. See docs/PERFORMANCE.md.

- npm run typecheck: tsc --noEmit with strict TypeScript. It needs about 4.7 GB from nothing, more than Node allows itself (4 GB), so the script gives it up to 8 GB.
- npm run lint: ESLint on src.
- npm run test: Vitest unit and integration tests (src and tests), with TZ set to Asia/Singapore.
- npm run check:lines: fails if any source file in src, prisma, scripts or tests has more than 450 lines of code. Blank and comment-only lines do not count.
- npm run check:one-function: see below.
- npm run check:codemap: see below.
- npm run check:reachable: see below.

The production build is separate: npm run check:build (runs npm run build).

ESLint also enforces that the raw database client (src/lib/db/client) is imported only from the files and folders in the no-restricted-imports override of eslint.config.mjs (docs/CONTRACTS.md section 2). That file is the only accurate list; run `node scripts/list-raw-client-files.mjs` to print it. Today it covers src/lib/{auth,permissions,workspace,audit,db,backup}, src/server/{auth,admin-identity,migration-import}, prisma, tests, six job files that read install-wide tables, and eight single-file lookups for public links and MCP tokens.

## npm run check:one-function

Fails when a source file in src, prisma, scripts or tests declares more than one top-level function, class or arrow/function-expression value (React components included). It skips *.test.ts, *.d.ts, src/app/**/route.ts, src/generated and prisma/migrations. Files listed in scripts/one-function-exceptions.json (each with a "file" and a "reason") are skipped.

## npm run check:codemap

Compares docs/CODEMAP.md and docs/codemap/*.md with the files tracked in git. Fails when a tracked file is not mentioned in a map, or a map names a path that does not exist.

## npm run check:reachable

Fails when a file in src or scripts cannot be reached from anything that runs, or is reached only by tests. It follows imports, dynamic imports, and strings that name a source file (including the file name of a plain .mjs worker such as merge-worker.mjs), starting from:

- the Next.js route, page, layout and other convention files in src/app, middleware, instrumentation, server.mjs, the config files, prisma/ and tests/setup.ts;
- every script whose path is written down anywhere except the code map: package.json, the CI file, a doc, or the script's own "Usage:" line.

A file that tests import but no running code does (a "test-only" file) fails too: either wire it in, delete it with its test, or add it to scripts/reachable-allowlist.json. Each allowlist line has a "path" (a file, or a folder ending in "/") and a "reason". The check also fails on a line with no reason and on a stale line (the file is gone, or something now uses it), so the list shrinks as work is wired in. Today it holds three operations only integration tests call (waiting on an owner decision), one test entry point and three test helpers.

## Lint tests (tests/lint)

Each one runs inside npm run test, takes well under a second, and fails with "path:line rule and how to fix". Each has examples that must fail and pass, and then scans today's code. A deliberate exception goes in the ALLOWED list at the top of the rule, with a one-line reason.

- field-messages-in-field: every FieldMessages in src/app/(staff) is inside a Field (or fieldset) and has a name matching an input there. Fix: move it inside the Field and give it the fieldErrors key.
- form-no-validate: a form in (staff) or (auth) with a required, email, url, min, max, minLength or pattern input spreads useKeptForm's formProps or sets noValidate. Fix: use useKeptForm, or add noValidate.
- kept-form-values: a staff form with two or more inputs does not use action={formAction} from useActionState (React clears it after a refused save). Fix: use useKeptForm and spread formProps.
- field-errors-only: FieldMessages messages never come from state.error or another whole-form error. Fix: feed it fieldErrors; show form-level errors with FormError or FormSummary.
- no-aria-label-on-plain: no aria-label on a span or div without a role. Fix: add a role, or use sr-only text and aria-hidden on the visible part (as TabBadge does).
- cookie-secure-from-env: no cookie Secure flag derived from NODE_ENV. Fix: use isCookieSecure() from @/lib/auth.
- no-test-file-imports: a test file never imports another *.test file (its tests would run twice). Fix: move the shared code into a non-test file.
- no-machine-paths: no home-directory paths (or file:// ones) in src, tests or scripts. Fix: os.tmpdir(), os.homedir(), or a path from the repo root.
- directive-first: a "use server" or "use client" directive is the first statement of the file (comments may come above it). Fix: move it above every import.
- count-noun-helper: no hand-written counted nouns such as `${n} documents` or "of " + n + " items" for a list of common nouns. Fix: countNoun(n, "document") from @/lib/labels/count-noun.
- section-words: nothing a person sees says partial, clause, standard clause or resolution preset, or "Required" for a section that is always on. Fix: say "section" and "Always on"; show a stored code through shownCode (@/lib/labels/shown-code). The allowed list is at the top of tests/lint/section-words.test.ts, each line with its reason.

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
