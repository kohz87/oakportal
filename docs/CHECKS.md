# Checks

## npm run check

Runs these in order and stops at the first failure:

- npm run typecheck: tsc --noEmit with strict TypeScript.
- npm run lint: ESLint on src.
- npm run test: Vitest unit and integration tests (src and tests), with TZ set to Asia/Singapore.
- npm run check:lines: fails if any source file in src, prisma, scripts or tests has more than 450 lines of code. Blank and comment-only lines do not count.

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
- CHECK_EMAIL and CHECK_PASSWORD: when both are set, the script signs in on /login before the visits.

To check only some paths, pass them as arguments:

    node scripts/check-screens.mjs /companies /setup/users

Dynamic segments such as [id] are visited as the id "sample", so those pages need a record with that id or they report not found.

Screenshots are saved to tests/output/screens/<width>/<path>.png.

## Ports and surfaces

- npm run dev and npm run start use PORT (default 3100); the public scripts use PUBLIC_PORT (default 3443). Both bind to BIND_HOST (default 0.0.0.0).
- The public process builds into .next-public, the staff process into .next, so they never share a build folder.
