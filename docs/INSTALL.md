# Installing Oakportal on a fresh machine

This guide takes a clean checkout to a running install with one Admin who can sign in, and then imports an Oakcloud backup. It assumes an empty PostgreSQL database. For the build-time security headers and the two-process layout, read [DEPLOY.md](DEPLOY.md) as well.

Do not run the sample-data seed (`npm run db:seed`) on a real install. It fills the database with made-up demo companies and users.

## 1. Requirements

- Node.js 24 (the `engines` field in package.json says `>=24 <25`) and npm.
- PostgreSQL 16, reachable from this machine.
- `openssl` for generating secrets.

## 2. Install the packages

From the app folder of the checkout:

```bash
npm ci
```

The repository has no `public/` folder and does not need one (fonts live in `src/app/fonts`); Next.js starts without it.

`npm ci` also installs the dev dependencies (tsx, TypeScript), which the setup script and the build need. `src/generated` (the Prisma client) is git-ignored and nothing generates it during install, so create the .env file (step 3) and then generate it:

```bash
npx prisma generate
```

## 3. Create the .env file

```bash
cp .env.example .env
chmod 600 .env
```

Set these values in .env. Never commit it.

| Variable | What to put |
| --- | --- |
| `DATABASE_URL` | `postgresql://oakportal:<password>@<host>:<port>/oakportal?schema=public` (the database from step 4) |
| `OAKPORTAL_DB_PORTS` | The port of your PostgreSQL, for example `5432`. The default in .env.example is `5434`, and Oakportal refuses any other port. Port 5433 is always refused (Oakcloud). |
| `SESSION_SECRET` | At least 32 characters. Run `openssl rand -hex 32` and paste the output. |
| `ENCRYPTION_KEY` | Exactly 64 hex characters. Run `openssl rand -hex 32` and paste the output. Keep a copy somewhere safe: connector secrets and backup keys are encrypted with it, and they cannot be read without it. |
| `APP_URL` | The address people use for the staff portal, for example `https://portal.example.com` or `http://192.168.1.20:3100`. Used in emails and to decide the Secure cookie flag. |
| `APP_PUBLIC_URL` | The public address clients see in links (HTTPS, through your firewall). Leave empty to use `APP_URL` for links. Signing certificates print the address of their verification page only when this is set, never `APP_URL`, because a certificate is not reissued. |
| `PORT` | Staff port, default `3100`. |
| `PUBLIC_PORT` | Public port, default `3443`. |
| `BIND_HOST` | Address to listen on, default `0.0.0.0`. |
| `COOKIE_SECURE` | Leave empty (Secure cookies follow `APP_URL`), or set `true` or `false` to force it. |
| `TZ` | `Asia/Singapore` |
| `UPDATE_CHECK_REPO` | Optional. The GitHub repository Setup › About checks for newer versions, as `owner/name`. Empty means `kohz87/oakportal`. |
| `UPDATE_CHECK_ENABLED` | Optional. `false` switches the update check off (no request to GitHub). Any other value or empty leaves it on. |
| `MAIL_MODE` | `outbox` (default: mail is written to the database and `storage/outbox/`) or `smtp` (set the connector in Setup > Connectors). |
| `STORAGE_PATH` | Folder for uploads and generated files, default `./storage`. Back it up with the database. |
| `OAK_CHROME` | Full path to a Chrome or Chromium binary, for example `/usr/bin/chromium`. Needed to make PDFs (documents, engagement letters, form responses). Without it Oakportal tries a developer-machine default that will not exist on your server. A path that does not exist is warned about at start-up. |
| `SCHEDULER_ENABLED` | `true` on exactly one staff process, so scheduled jobs run once. |
| `OAKCLOUD_IMPORT_ENABLED` | Leave empty (the import is on). `false` switches it off after the switch-over. |

Do not set `APP_SURFACE` in .env. The npm scripts set it for the public process and for the public build (see step 8). `TEST_DATABASE_URL` is only for the test suite, and `SEED_PASSWORD` is only for the sample-data seed; neither is needed here.

## 4. Create the database

Use your own names and password. The database name must not contain "oakcloud".

```bash
sudo -u postgres psql -c "CREATE ROLE oakportal LOGIN PASSWORD 'choose-a-password';"
sudo -u postgres psql -c "CREATE DATABASE oakportal OWNER oakportal;"
```

## 5. Apply the migrations

```bash
npx prisma migrate deploy
```

This creates the tables. `prisma.config.ts` checks `DATABASE_URL` against the rules above before it runs. Do not run `prisma migrate reset` on this database.

## 6. Create the workspace and the first Admin

```bash
npx tsx scripts/setup/create-first-admin.ts --workspace "Firm Name" --slug firm-slug --email you@firm.example --name "Your Name"
```

- The script asks for the password twice on a terminal (no echo). Piped input is read as the first line. The password must be at least 12 characters, with a number, an upper-case and a lower-case letter, and at most 72 bytes.
- Add `--generate-password` to have a random password printed once, instead of typing one. Copy it at once.
- Add `--with-starter-set` to also add the standard Singapore reference data: the business calendar with MOM public holidays, the four deadline rules (ECI, Form C, AGM, annual return), the service catalogue, the default pipelines and the chart of accounts. It adds no clients, contacts or templates, and it can be re-run later with `--allow-existing`. Without it those screens start empty and each shows a link to set it up. Leave it off if you will import an Oakcloud backup into this same workspace.
- The Admin is ACTIVE, has the Admin role with its full permissions, and must change the password at first sign-in.
- The script refuses to run if any user or workspace already exists. Add `--allow-existing` to add only a missing workspace or Admin. It never changes an existing account's password.
- `--slug` must not be the slug of a workspace in an Oakcloud backup you plan to import (step 10). The import stops when a slug already exists with a different id.
- Run `npx tsx scripts/setup/create-first-admin.ts --help` for the full list of arguments.

## 7. Build the staff process

```bash
npm run build
```

The build reads the security-header inputs (APP_SURFACE, COOKIE_SECURE, APP_URL) from its environment and writes the staff build to `.next`. It prints lines beginning `[oakportal build]` that say which surface it built, and whether HSTS is on. Check them: a build with the wrong surface or HSTS state must be rebuilt, not patched at start-up. See [DEPLOY.md](DEPLOY.md).

## 8. Build the public process

```bash
APP_SURFACE=public npm run build
```

This writes the public build to `.next-public`, so both builds can sit side by side. Use the same APP_URL and COOKIE_SECURE values as the staff build.

## 9. Start both processes

```bash
npm run start
```

This starts the staff process on `PORT` (default 3100). In another shell:

```bash
PUBLIC_PORT=3443 npm run start:public
```

This starts the public process on `PUBLIC_PORT`. It serves only the client pages (signing, forms, document requests and the certificate check) and returns 404 for everything else. Put it behind your HTTPS proxy or firewall as described in [DEPLOY.md](DEPLOY.md).

Keep both processes running under a service manager (systemd or similar) in production.

## 10. First sign-in and the Oakcloud import

1. Open `http://<host>:3100/login` (or your `APP_URL`) and sign in with the Admin's email and the password from step 6.
2. You are sent to the change-password page. Choose a new password. The rules are the same as in step 6.
3. Go to **Setup > Backup > Import** (the page is `/setup/backup/import`). It needs the backup:update permission, which the Admin has.
4. Upload the Oakcloud backup file (or copy it into `STORAGE_PATH/imports` and pick it from there).
5. Type the backup password for the preview. The preview lists counts, blockers and the workspaces found. Fix any blocker before you continue.
6. Type `IMPORT` to start the import. Only one preview or import runs at a time.

Notes on the import:

- The backup password is used for that run only. It is never stored or logged.
- Each Oakcloud workspace is created with its own id and slug. If a workspace with the same slug already exists with a different id, the import stops. Compare the slugs in the preview with the `--slug` you chose in step 6.
- Users are matched by email. An account with the same email as one in the backup is kept as it is (its password does not change) and linked to the imported workspaces. Use your real email in step 6 if you want to sign in to the imported data with the same account.
- The workspace created in step 6 stays as it is, and is separate from the imported workspaces.

## 11. Check it

- Sign in to the staff process and open the imported workspace.
- Open Setup > Connectors and confirm the mail and AI settings you need. For Microsoft 365 (email through a shared mailbox, SharePoint, calendar, sign-in) follow docs/MICROSOFT-365-SETUP.md; every Microsoft 365 feature starts switched off.
- Open Setup > Backup and make a first backup.

## If the server is lost

You need three copies, kept on another machine. The first two are worth making every day; without the third, part of the data cannot be read.

- **The database**, as a dump. **The storage folder** (`STORAGE_PATH`): uploads, signed copies, generated files and the backups made on the backup page. Make the dump first and copy the folder after it: a file added in between does no harm, but a file the dump names and the copy lacks is lost.

  ```bash
  pg_dump -Fc -h <host> -p <port> -U oakportal -f oakportal.dump oakportal
  rsync -a <STORAGE_PATH>/ <other machine>:oakportal-storage/
  ```

- **The `ENCRYPTION_KEY`**, once, in a password manager. Keep it apart from the other two: whoever has all three can read everything.

A backup made on the backup page is not enough by itself. It lies in the storage folder of the same server, and it can only be restored into an install that already has its workspace. It is there to undo a mistake.

To get back to a running install:

1. Do steps 1 to 3 above on the new machine: the packages, the .env and `npx prisma generate`. Use the same version of Oakportal as before, or a newer one. Put the **old** `ENCRYPTION_KEY` in the .env. `SESSION_SECRET` may be new (everyone signs in again). Set `SCHEDULER_ENABLED=false` for now, so no job sends reminders before you have looked.
2. Do step 4: the role and an **empty** database. Do not start Oakportal and do not run steps 5 and 6 on it yet.
3. Put the dump back. It must end without an error:

   ```bash
   pg_restore --no-owner --exit-on-error -h <host> -p <port> -U oakportal -d oakportal oakportal.dump
   ```

4. Copy the storage folder to the new `STORAGE_PATH`. The user that runs Oakportal must be able to read and write it.
5. Run `npx prisma migrate deploy`. With the same version it says there is nothing to apply; with a newer one it brings the database up to date.
6. Do steps 7 to 9: build and start both processes. Skip step 6: the people and their passwords are in the dump.
7. Check it. Sign in with your usual password, open a client document and download it (the storage folder is right), and open Setup > Connectors and test one (the key is right). Backups that were being made when the dump was taken show as failed; that is normal.
8. Set `SCHEDULER_ENABLED=true`, restart the staff process, and make a new backup under Setup > Backup. Point the public address at the new machine. Whatever was done after the dump was made is gone: reminders may go out a second time, and a client who signed after it has to sign again.

If the `ENCRYPTION_KEY` is lost, Oakportal still runs with a new one, but these cannot be read again: connector passwords and keys, stored ID numbers, the links already sent to clients (they still open, but cannot be shown or sent again), and the backup password's key (remove the backup password and set it again; locked backups still open with their password).

## Troubleshooting

- `Environment validation failed`: a required value is missing or malformed (SESSION_SECRET, ENCRYPTION_KEY, DATABASE_URL, APP_URL). The message names the variable.
- `DATABASE_URL port ... is not in OAKPORTAL_DB_PORTS`: set `OAKPORTAL_DB_PORTS` to your PostgreSQL port.
- A module-not-found error for `src/generated/prisma`: run `npx prisma generate`.
- `The database already has ... user(s)`: the setup only runs on an empty install. Use `--allow-existing` only to add a missing workspace or Admin.
