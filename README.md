# Oakportal

Oakportal is a practice-management portal for a Singapore corporate-services firm, built on Next.js 15, Prisma 7 and PostgreSQL 16. It replaces Oakcloud and covers:

- **Clients:** companies (with ACRA records), contacts and communication.
- **Work:** tasks, pipelines, deadlines and services.
- **Documents:** the document vault, document generation from Word and HTML templates, e-signing, client forms and an intake inbox.
- **Money:** billing, agreements, exchange rates and the chart of accounts.
- **Setup:** users, roles and audit logs, plus backups and an import from Oakcloud.
- **[Score](#integrating-with-score):** an agent team (a separate app) that answers questions and picks up work, connected through MCP and signed webhooks.

All sample data in this repository (companies, people and ID numbers) is made up.

## Contents

- [Requirements](#requirements)
- [Quick start (development, with sample data)](#quick-start-development-with-sample-data)
- [Installing for real use](#installing-for-real-use)
- [Updating an install](#updating-an-install)
- [Integrating with Score](#integrating-with-score)
- [Checks and CI](#checks-and-ci)
- [Project layout and house rules](#project-layout-and-house-rules)
- [Further reading](#further-reading)

## Requirements

- **Node.js 24** (`engines` is `>=24 <25`) and npm.
- **PostgreSQL 16.** Oakportal only connects to the ports listed in `OAKPORTAL_DB_PORTS`, and never to port 5433, which is reserved for Oakcloud.
- **Chrome or Chromium** for PDFs (documents, engagement letters, signed copies). Set `OAK_CHROME` to its path.
- **LibreOffice** (`soffice`) to turn Word templates into PDFs. Set `OAK_SOFFICE` if it isn't on the `PATH`.
- `openssl` to generate secrets.

## Quick start (development, with sample data)

```bash
npm ci
cp .env.example .env && chmod 600 .env
```

Edit `.env`:

- `DATABASE_URL`: your PostgreSQL database. Its port must be listed in `OAKPORTAL_DB_PORTS`; the default is 5434.
- `TEST_DATABASE_URL`: a separate database whose name contains "test", used by the test suite.
- `SESSION_SECRET` and `ENCRYPTION_KEY`: run `openssl rand -hex 32` once for each.
- `SEED_PASSWORD`: the password the sample users will get.

Then:

```bash
npx prisma generate          # the Prisma client (src/generated is not committed)
npx prisma migrate deploy    # create the tables
npm run db:seed              # made-up sample firm, clients and users (development only)
npm run dev                  # staff portal at http://localhost:3100
```

Sign in as `meiling.tan@oaktree.example` (an Admin) with your `SEED_PASSWORD`. The client-facing pages run as a separate process: `npm run dev:public` serves them on `PUBLIC_PORT` (default 3443).

Never run `npm run db:seed` against a real install.

## Installing for real use

The full guide is [docs/INSTALL.md](docs/INSTALL.md). In short:

1. `npm ci`, then copy `.env.example` to `.env` and fill it in. The table in the install guide explains every variable, including `APP_URL`, `APP_PUBLIC_URL`, `MAIL_MODE`, `STORAGE_PATH`, `OAK_CHROME` and `SCHEDULER_ENABLED`.
2. Create the database, then run `npx prisma generate` and `npx prisma migrate deploy`.
3. Create the workspace and the first Admin:
   ```bash
   npx tsx scripts/setup/create-first-admin.ts --workspace "Firm Name" --slug firm-slug \
     --email you@firm.example --name "Your Name" [--with-starter-set]
   ```
   `--with-starter-set` adds the Singapore reference data: the business calendar, deadline rules, service catalogue, pipelines and chart of accounts.
4. Build and start the two processes:
   ```bash
   npm run build && npm run start                      # staff portal (PORT, default 3100)
   APP_SURFACE=public npm run build                    # public pages, built into .next-public
   PUBLIC_PORT=3443 npm run start:public               # signing, forms, document requests
   ```
   Keep both running under a service manager such as systemd. Set `SCHEDULER_ENABLED=true` on exactly one staff process.
5. Sign in, change the password, and (optionally) import an Oakcloud backup in **Setup › Backup › Import**.

[docs/DEPLOY.md](docs/DEPLOY.md) covers the security headers (fixed at build time), HTTPS, PDF fonts, database pool size and reaching the install from more than one address.

**Plain HTTP on a local network:** leave `COOKIE_SECURE` empty and use an `http://` `APP_URL`. Cookies then work without HTTPS. Before anyone uses the install over the internet, put it behind HTTPS (a reverse proxy or a tunnel).

## Updating an install

Back up the database and the storage folder first ([docs/INSTALL.md](docs/INSTALL.md), "If the server is lost").

```bash
git pull --ff-only
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build && APP_SURFACE=public npm run build
# then restart the staff and public processes
```

Setup › About shows the running version and whether a newer release is out. To publish a version, see "Releasing a version" in [docs/DEPLOY.md](docs/DEPLOY.md).

## Integrating with Score

Score is a separate agent-team app, built on Hermes, that Oakportal hands work to. The two talk in both directions:

| Direction | How | What it's for |
|---|---|---|
| Score → Oakportal | MCP at `/mcp` on the staff process, with a bearer agent token | Agents read records, make proposals (a person approves them in the intake inbox), report back, and, only if an Admin switches it on, act directly |
| Oakportal → Score | Signed webhooks ("triggers") to Score's `/hooks/<id>` | The **Ask Score** window, plus "hand to Score" work: a company, overdue deadlines, a declined envelope, an intake item, a pipeline agent step or a vault document |

Setup, briefly. The step-by-step guide, with both job templates, is [docs/SCORE-SETUP.md](docs/SCORE-SETUP.md).

1. **Give the agents Oakportal's tools.**
   - In Oakportal, open **Setup › MCP and agents**. Switch on the tools you want, then choose **New agent token**. The token gets the permissions of the person who creates it, and it is shown only once.
   - On the Score machine, add the server to each agent profile:
     ```bash
     hermes --profile <agent> mcp add oakportal --url http://127.0.0.1:3100/mcp --auth header
     ```
   - `/mcp` only answers callers on the same machine. If Score runs on another machine, set `MCP_ALLOW_LAN=true`.
2. **Create two triggers in Score:**
   - **Ask Score**, with "Close when answered" on.
   - **Oakportal work**, one trigger shared by all six work kinds.

   Use the field mapping `Reference → ref`, `Title → title`, `Link → link`, `Details → details.0`, and leave report-back off. Oakportal shows both job templates under **Setup › MCP and agents › Score triggers**, with a Copy button.
3. **Paste each trigger's address and signing secret into Oakportal** (Setup › MCP and agents › Score triggers).
   - Put the Ask Score trigger in the Ask Score row.
   - Put the work trigger in any work row, then choose **Use for all work kinds**.
   - Switch the rows on. The "hand to Score" buttons appear only for kinds that are switched on.
4. **Answers come back into the Ask Score window.** The Ask Score job calls `post_score_reply` with the question id, and the answer appears under the question.

Environment settings for Score:

| Variable | When you need it |
|---|---|
| `MCP_ALLOW_LAN=true` | Score calls `/mcp` from another machine |
| `SCORE_LOCAL_PORTS` | Score runs on this machine on a port other than 8740 (plain http to localhost) |
| `SCORE_TRIGGER_ORIGINS`, `SCORE_CA_FILE` | Score is served over https on the local network with its own CA. List the exact origin, for example `https://192.168.1.50:8741`, and the path to Score's `ca.crt` |
| `SCORE_PUBLIC_URL` | Score's connection address is `127.0.0.1` but staff open Score at another address. This fixes the "Open Score" link |

Oakportal never sends ID numbers or secrets to Score. Restoring backups or deleted items is never available to an agent.

## Checks and CI

```bash
npm run check      # typecheck, lint, all tests, line limits, one-function rule, code map
npm run e2e        # browser flows against a running dev server (see scripts/e2e)
```

The integration tests need `TEST_DATABASE_URL` pointing at a migrated database whose name contains "test". Tests that need the Oakcloud fixture or Oakcloud's source are skipped when those aren't present.

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on every pull request and on pushes to `main`:

1. Starts PostgreSQL 16 and generates throwaway secrets.
2. `npm ci`, `prisma generate` and `prisma migrate deploy`.
3. `npm run check`.
4. A production build of both surfaces.

## Project layout and house rules

```
src/app/(staff)/     staff portal pages and server actions
src/app/(auth)/      sign-in, password reset and change
src/app/(public)/    client pages (signing, forms, document requests)
src/app/mcp/         the MCP endpoint for Score agents
src/server/          services, permissions, audit
src/lib/             shared helpers (dates, validation, PDF, templates)
src/components/      UI components and the app shell
prisma/              schema, migrations, sample-data seed
scripts/             setup, migration, e2e and check scripts
tests/               integration and migration tests
docs/                install, deploy, Score, contracts, code map
```

- No source file over 450 lines (`npm run check:lines`).
- One function per file (`npm run check:one-function`).
- Every file has a line in the code map, [docs/CODEMAP.md](docs/CODEMAP.md) (`npm run check:codemap`).
- UI copy is plain English in sentence case. The shared patterns are in [docs/UI-PATTERNS.md](docs/UI-PATTERNS.md).

## Further reading

- [docs/INSTALL.md](docs/INSTALL.md): installing on a fresh machine and importing from Oakcloud.
- [docs/DEPLOY.md](docs/DEPLOY.md): the two processes, security headers, HTTPS, PDFs and fonts.
- [docs/SCORE-SETUP.md](docs/SCORE-SETUP.md): the full Score setup, both job templates, and what agents can and can't do.
- [docs/CONTRACTS.md](docs/CONTRACTS.md): contracts between the parts of the system.
- [docs/CHECKS.md](docs/CHECKS.md): what each check does.
- [docs/migration/](docs/migration/README.md): the Oakcloud import mapping and runbook.
- [docs/PROJECT-NOTES.md](docs/PROJECT-NOTES.md): the plan and decisions.
