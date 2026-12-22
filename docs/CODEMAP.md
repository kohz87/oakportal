# Oakportal code map

Every file in src/ (except src/generated), prisma/ (except migrations), scripts/, tests/ and docs/, plus the root config files, has exactly one line in the map files below. The line reads "path — what it does", one short sentence. Files are grouped by folder under a heading per area.

Update the right file in the same change as the code: add a line when you add a file, edit it when behaviour changes, delete it when the file goes. Run "node scripts/check-codemap.mjs" to check. It counts tracked files and untracked files that git does not ignore, so new work is caught before the commit. Lines that do not start with a path and " — " are prose and are ignored.

Map files:
- [codemap/automations.md](codemap/automations.md): the automation module, from schema to runner and tests
- [codemap/app.md](codemap/app.md): src/app, the routes, layouts and server actions
- [codemap/app-work.md](codemap/app-work.md): src/app/(staff) tasks, pipelines, deadlines, services, setup (calendar, catalog, rules) and _shared
- [codemap/server-work.md](codemap/server-work.md): src/server tasks, pipelines, deadlines, client-services, calendar, catalog, rules
- [codemap/components.md](codemap/components.md): src/components and src/styles
- [codemap/server.md](codemap/server.md): src/server, the services
- [codemap/lib.md](codemap/lib.md): src/lib and the src root files (middleware, instrumentation)
- [codemap/database.md](codemap/database.md): prisma schema and seed data
- [codemap/tests-scripts.md](codemap/tests-scripts.md): tests and scripts
- [codemap/docs-config.md](codemap/docs-config.md): docs and the root config files

Not listed: src/generated (Prisma client), prisma/migrations/, tests/output/ (screenshots from check:screens), package-lock.json, node_modules, .next, storage.
