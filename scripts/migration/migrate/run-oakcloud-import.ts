import { resolve } from "node:path";
import { openOakcloudBackup } from "@/server/migration-import/oakcloud-backup/open-oakcloud-backup";
import { createBackupFilesPort } from "./source/backup/backup-files-port";
import { createBackupSourcePort } from "./source/backup/backup-source-port";
import { listSourceTenants } from "./source/list-source-tenants";
import { MODULES } from "./modules/registry";
import { checkOakcloudSchema } from "./import/check-oakcloud-schema";
import { refuseUnauthorisedWorkspaces, type AuthoriseExistingWorkspace } from "./import/refuse-unauthorised-workspaces";
import { importWorkspace } from "./import/import-workspace";
import type { MigratedWorkspace } from "./import/migrated-workspace";
import { safeReason } from "./import/safe-reason";
import { startReport } from "./import/start-report";
import { verifyWorkspace } from "./import/verify-workspace";
import type { OakcloudImportReport } from "./report/oakcloud-import-report";
import { loadTargetClient } from "./target/target-client";

export type ImportPhase = "extract" | "migrate" | "verify";

export interface OakcloudImportInput {
  backupPath: string;
  password: string;
  dryRun: boolean;
  /** Folder for the staging copy of the backup. Defaults to the system temp folder. */
  stagingRoot?: string;
  onProgress?: (p: { phase: ImportPhase; workspace?: string; module?: string; done: number; total: number }) => void;
  /** Called, and awaited, right after a real run creates a workspace (its Oakportal id), before any module of it runs. */
  onWorkspaceCreated?: (workspaceId: string) => void | Promise<void>;
  /** A real run asks this for each workspace of the backup that already exists; one refusal stops the run before anything is written. Omitted (command line): no check. */
  authoriseExistingWorkspace?: AuthoriseExistingWorkspace;
}

// Imports every workspace of an Oakcloud full backup (.oakbackup) into Oakportal, then verifies each one. A dry run reads
// everything and writes nothing (and verifies nothing, because nothing was copied).
//  - The backup is opened first. A wrong password, a damaged file or a refused file throws (BackupImportError): there is no
//    manifest to report on. Everything after that is reported: a problem is a blocker in the report, never a throw.
//  - The staging folder is always removed, whatever happens.
//  - Each workspace is copied with its own context, in dependency order (identity first). Users are matched by email, so
//    a user who is already there is kept; a repeat run changes nothing that is already copied.
//  - Callers own the process: this never loads dotenv, sets an exit code or disconnects the database.
// The report holds counts, ids and reasons only.
export async function runOakcloudImport(input: OakcloudImportInput): Promise<OakcloudImportReport> {
  if (!process.env.ENCRYPTION_KEY) throw new Error("ENCRYPTION_KEY is not set; ID numbers cannot be encrypted without it");
  const progress = input.onProgress ?? ((): void => undefined);
  progress({ phase: "extract", done: 0, total: 1 });
  const handle = await openOakcloudBackup(resolve(input.backupPath), input.password, { stagingRoot: input.stagingRoot });
  const source = createBackupSourcePort(handle);
  const files = createBackupFilesPort(handle);
  // Pure: it only reads the manifest. Made before the try so the notices can be added to it after any outcome.
  const report = startReport(handle.manifest, input.dryRun, checkOakcloudSchema(handle.manifest.migrations, undefined, new Map(handle.manifest.tables.map((t) => [t.name, t.columns]))));
  try {
    progress({ phase: "extract", done: 1, total: 1 });
    const wanted = handle.manifest.workspaces;
    report.workspaces = wanted.map((w) => ({ id: w.id, name: w.name, slug: "", modules: [] }));
    if (report.blockers.length > 0) return report;

    const tenants = await listSourceTenants(source).catch((error: unknown) => {
      report.blockers.push("The workspace list could not be read from the backup (" + safeReason(error) + ").");
      return [];
    });
    if (report.blockers.length > 0) return report;
    const target = await loadTargetClient();
    if (!input.dryRun && input.authoriseExistingWorkspace !== undefined) {
      report.blockers.push(...(await refuseUnauthorisedWorkspaces(target, tenants, input.authoriseExistingWorkspace)));
      if (report.blockers.length > 0) return report;
    }

    const migrated: Array<{ done: MigratedWorkspace; index: number }> = [];
    let done = 0;
    for (const [index, listed] of wanted.entries()) {
      const tenant = tenants.find((t) => t.id === listed.id);
      if (tenant === undefined) {
        report.blockers.push("Workspace " + listed.id + " is in the manifest but not in the backup's workspace table; not imported.");
        continue;
      }
      const result = await importWorkspace({
        source,
        files,
        target,
        tenant,
        dryRun: input.dryRun,
        blockers: report.blockers,
        onWorkspaceCreated: input.onWorkspaceCreated,
        onModuleDone: () => {
          done += 1;
          progress({ phase: "migrate", workspace: tenant.slug, done, total: wanted.length * MODULES.length });
        },
      });
      report.workspaces[index] = result.entry;
      if (result.migrated !== null) migrated.push({ done: result.migrated, index });
    }
    if (input.dryRun) return report;

    for (const [n, item] of migrated.entries()) {
      progress({ phase: "verify", workspace: item.done.slug, done: n, total: migrated.length });
      report.warnings.push(
        ...(await verifyWorkspace({ source, files, target, migrated: item.done, entry: report.workspaces[item.index] }, report.blockers)),
      );
    }
    progress({ phase: "verify", done: migrated.length, total: migrated.length });
    return report;
  } finally {
    // What reading an older backup filled in (tables read as empty, columns read as their default), once each, after the run.
    report.warnings.push(...(source.notices ?? []));
    await source.close();
  }
}
