# Deploying Oakportal

## The two processes

One codebase, two processes (docs/CONTRACTS.md section 6). The staff process serves the portal; the public process serves only the client pages (signing, forms, document requests, certificate check). Each is built and started on its own.

```
# staff process (builds into .next)
npm run build
npm start

# public process (builds into .next-public)
APP_SURFACE=public npm run build
npm run start:public
```

## Database connections

Each process keeps a pool of at most 10 Postgres connections by default. Set `OAKPORTAL_DB_POOL_MAX` (a whole number from 1 to 200) in the .env to change it; leave it empty for 10. The staff and public processes each have their own pool, so keep twice the value (plus a few for jobs and tools) below the server's `max_connections`. A scheduled job takes one extra dedicated connection outside the pool while it runs, so long jobs do not use up the pool.

## Chrome for PDFs

PDF generation needs a Chrome or Chromium binary. Install one on the server (for example `apt install chromium`) and set `OAK_CHROME` in the .env of the **staff** process to its full path, for example `OAK_CHROME=/usr/bin/chromium`. If the file does not exist, the first PDF logs the error "Set OAK_CHROME to a Chrome or Chromium binary". Do not rely on a Playwright browser: updating Playwright can delete it.

## PDF fonts

Signed PDFs and certificates print names and typed values outside Latin-1 (Arabic, Devanagari, Tamil, Chinese, Japanese, Vietnamese, curly quotes) with the Noto fonts in `assets/fonts/` (Noto Sans, Noto Sans Arabic, Noto Sans Devanagari, Noto Sans Tamil, Noto Sans SC, about 14 MB, SIL Open Font License; the licence texts sit beside them). The files are read from disk at run time, from the first of these folders that has the file: `OAK_FONTS_DIR` (optional environment variable), `assets/fonts` under the process working directory (`process.cwd()`), then `assets/fonts` found relative to the app code. Copy that folder to the server and start the processes from the app root (or set `OAK_FONTS_DIR`). Each font is read and parsed once per process, and the font subsets are padded at run time to work around a glyph-corruption bug in `@pdf-lib/fontkit` 1.1.1 (`src/lib/pdf-fonts/pad-subset-glyphs.ts`). They are subsetted, so a signed PDF only carries the glyphs it uses. If a file is missing or unreadable, completion still succeeds: the characters that font would have covered print as "?" and are reported as below. A character no font covers prints as "?" and writes an ESIGNING_PDF_CHARACTERS_UNSUPPORTED audit entry on the envelope.

Generated documents print in Gelasio (four files, about 0.6 MB, SIL Open Font License, `OFL-Gelasio.txt`), read from the same folders. Its widths are those of Georgia, which the Word file names. If a file is missing, the PDF is still made, in the next font of the list below whose files are there, and an error is logged. Documents made before this font was bundled keep the font they named.

A template, or words in it, can also be set in Arial, Times New Roman, Calibri, Cambria or Georgia. They print in free fonts of the same widths from the same folder, four files each (`-Regular`, `-Bold`, `-Italic`, `-BoldItalic`): Liberation Sans, Liberation Serif, Carlito, Caladea and Gelasio. The editors offer only the fonts whose four files are on the server, so adding the files and restarting is all it takes to offer one. All five are in the repository, with their licences (`OFL-Liberation.txt`, `OFL-Carlito.txt`, `OFL-Caladea.txt`, `OFL-Gelasio.txt`). When a template or document names a font whose files are missing, the next one with a like look is put into the PDF in its place (Arial for Calibri, Times New Roman for Cambria), an error in the log names both, and the report of a converted Word template says so. The fonts are put into the PDF from these files, the letterhead included, so none has to be installed on the server.

## Security headers are fixed at build time

`next.config.ts` computes the response headers once, while `next build` runs, and the build keeps them. Changing an environment variable and restarting does not change them. These three values must be in the environment of the **build**, the same values the deployed process runs with:

| Variable | What it fixes in the build |
| --- | --- |
| `APP_SURFACE` | `public` gives the public process its headers (Referrer-Policy no-referrer, Cross-Origin-Resource-Policy same-origin) and its own `.next-public` folder. Empty or `staff` is the staff process. |
| `COOKIE_SECURE` | `true` turns on the Secure cookie flag and the Strict-Transport-Security header; `false` turns both off. |
| `APP_URL` | When `COOKIE_SECURE` is empty, an `https://` APP_URL turns both on. |

Cookies and HSTS follow one rule (`src/lib/http/secure-from-env.ts`), so they never disagree. The cookie flag is also read when the process runs; the header is not.

A build prints what it saw:

```
[oakportal build] surface=public (Referrer-Policy no-referrer, CORP same-origin)
[oakportal build] HSTS ON (APP_URL is https)
[oakportal build] These headers are fixed at build time: build with the deploy .env values ...
```

A build with `HSTS OFF` prints a warning. That is right for a local or LAN-only HTTP install and wrong for an internet-facing HTTPS one: rebuild with the deploy values. A build with an `APP_SURFACE` other than `staff`, `public` or empty stops with an error, because it would silently build the staff headers.

Build in an environment that has the deploy `.env` (or export the three values), for example in CI: `APP_URL=https://portal.example.com APP_SURFACE=public npm run build`.

`includeSubDomains` is part of the HSTS header: do not serve any plain-HTTP site under the portal host name.


## Updating an install

Back up first: Setup › Backup › "Back up now" for a mistake inside the app, and for a lost or damaged database a copy with `pg_dump` and a copy of the storage folder (docs/INSTALL.md, "If the server is lost").

Then run these from the install's app folder after new commits land:

1. `git pull --ff-only`
2. `npm ci` (always; it installs exactly what package-lock.json lists, so use it instead of `npm install` on a server)
3. `npx prisma generate` (always; the generated client in src/generated is not committed, and a stale one fails the type check during the build)
4. `npx prisma migrate deploy`
5. Build both surfaces: `npm run build` and `APP_SURFACE=public npm run build`
6. Restart the staff and public servers.

`20261231000000_contact_screenings` only adds one new table, for the screening results of contacts. No row changes, and the version before it still runs with it. Apply it before the new version starts, because the new code reads the table.

`20261231100000_sentroweb_checks` only adds two new tables, for the checks in Sentroweb. No row changes, and the version before it still runs with it. Apply it before the new version starts. A check needs Chrome on the server (OAK_CHROME, as for PDFs), the way out to Sentroweb, and its sign-in in Setup > Connectors, Sentroweb screening; a connector saved with an API key before must be filled in again. With SCHEDULER_ENABLED=true the job screening-runs takes checks that were waiting at a restart.

`20261226000000_section_settings` only adds: `settings` on the library sections, their versions and their drafts, and `header` on the drafts. All four may be empty, no row changes, and the version before it still runs with them. Apply it before the new version starts, because the new code reads these columns.

The order matters for `20261224000000_signature_ids`: apply it before the new version starts, because the new code reads its columns. It adds two nullable columns and one unique index over an empty column, and changes no rows, so the lock is short, and the version still running keeps working, also for people who are signing at that moment. Signatures made before the restart have no signature ID, and none is added later.

Setup › About shows the version this install was built from and, from GitHub's release tags, whether a newer one is out. It only tells you: it never pulls, builds or restarts anything. `UPDATE_CHECK_ENABLED=false` switches the check off; `UPDATE_CHECK_REPO` points it at another repository (see docs/INSTALL.md).

## Clearing templates from a shell

`scripts/setup/clear-templates.ts` does what Setup > Templates > Remove all but… does, with the same rules and audit records. It prints ids and counts only.

Run it in the folder of the install itself: the `.env` there says which database it works on. Its first line is `Database: <name>`, before it reads or changes anything. If that is not the one you mean, stop.

1. Dry run, which changes nothing: `npx tsx scripts/setup/clear-templates.ts --workspace <id> --user <owner's id>`. Add `--keep <id>,<id>` for what has to stay. Templates that stay only because they may be a service agreement (named like an engagement letter, or a Word file that can't be read) are listed with that reason: `--release <id>,<id>` lets them go. Give the same `--keep` and `--release` in step 3.
2. Copy the whole database, without choosing tables. Where Postgres runs in a container, `pg_dump` is in there: `docker exec <container> pg_dump -U <database user> --format=custom <database> > <file>` (find the container with `docker ps`; no `-t` flag, which would spoil the file). Otherwise: `pg_dump --format=custom --file=<file> <database>`. The file holds everything the database does: `umask 077` first, and delete it when it is not needed any more.
3. The same command with `--apply --expect <templates>,<sections> --copy <file>`, with the two numbers of the dry run.
4. To take it back: `--undo <group> --copy <a new copy>`, or Restore all in the recycle bin, for 30 days.

It refuses a copy that is over 30 minutes old, is cut short, lacks the data of any table (it says which), is of another database, or does not hold every template and section of the workspace as it is at that moment.

## Releasing a version

Releases are git tags `vX.Y.Z` on `main` of https://github.com/kohz87/oakportal, each with a GitHub release that has notes. The update check reads these tags (a tag with anything after the three numbers, such as `v1.0.0-rc.1`, is ignored).

1. Bump `version` in package.json (and package-lock.json) to the new number.
2. Add a `## X.Y.Z` section to CHANGELOG.md in plain English.
3. Merge to `main`.
4. Tag the merge commit with an annotated tag and push it: `git tag -a vX.Y.Z -m "Oakportal X.Y.Z" <merge commit>` then `git push origin vX.Y.Z`.
5. Create the release with the CHANGELOG section as its notes: copy that section to a file and run `gh release create vX.Y.Z --notes-file <that file>`. (`--notes-from-tag` also works because the tag is annotated, but it only publishes the one-line tag message.)

The version shown in Setup › About is fixed when the app is built, so installs show the new number after they update and rebuild.


## Reaching the install from more than one address
Redirects (after sign-in, for example) keep the address in the browser only when it is a known address of this install: the `APP_URL` host, or the address the server binds to. Any other address is sent to `APP_URL`. This stops a forged Host header from sending people elsewhere.
To use the install from a second address, such as a port forwarded from the internet, list it in `APP_EXTRA_ORIGINS` as full origins separated by commas (`APP_EXTRA_ORIGINS=http://portal.example.com:8443`), then restart. No rebuild is needed.
To call Score at an https address on the local network, set `SCORE_TRIGGER_ORIGINS` (exact https origins) and `SCORE_CA_FILE` (Score's ca.crt) and restart (docs/SCORE-SETUP.md, "Score in remote mode").

Microsoft 365 (Graph) is a connector, set up in Setup > Connectors with the steps in docs/MICROSOFT-365-SETUP.md. Its sign-in switch needs the staff site on HTTPS. The migration `20261208100000_microsoft_365` only adds tables and nullable columns.
Client links in emails (signing, forms, document requests) use `APP_PUBLIC_URL`. Set it to the address clients can reach from the internet. Signing certificates print their verification page address only when it is set.
Before staff or clients use the install over the internet, put it behind HTTPS (a reverse proxy such as Caddy with a certificate, or a tunnel). Over plain HTTP, passwords and client documents cross the internet unencrypted.
