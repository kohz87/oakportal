import type { PrismaClient } from "@/generated/prisma/client";
import { mergeExpectations } from "../../verify/reports/merge-expectations";
import { runWorkspaceVerification } from "../../verify/run-workspace-verification";
import { buildReport } from "../report/build-report";
import type { OakcloudImportWorkspaceReport } from "../report/oakcloud-import-report";
import type { SourceFilesPort, SourcePort } from "../source/source-port";
import { describeVerification } from "./describe-verification";
import type { MigratedWorkspace } from "./migrated-workspace";
import { safeReason } from "./safe-reason";

// Verifies one copied workspace against the backup, using this run's own counts as the expectations. Sets entry.verify and
// returns the finding lines for the report's warnings. A verification that cannot run is a blocker.
export async function verifyWorkspace(
  input: { source: SourcePort; files: SourceFilesPort | null; target: PrismaClient; migrated: MigratedWorkspace; entry: OakcloudImportWorkspaceReport },
  blockers: string[],
): Promise<string[]> {
  const { migrated, entry } = input;
  try {
    const run = buildReport(
      { dryRun: false, workspace: { slug: migrated.slug, id: migrated.tenant.id, created: false }, sourceTenantId: migrated.tenant.id },
      migrated.results,
    );
    const expectations = mergeExpectations([{ file: "this import run", report: run }], migrated.slug, migrated.tenant.id);
    const report = await runWorkspaceVerification({
      source: input.source,
      files: input.files,
      target: input.target,
      slug: migrated.slug,
      tenantId: migrated.tenant.id,
      showMasked: false,
      expectations,
    });
    const described = describeVerification(report);
    entry.verify = described.verify;
    return described.lines;
  } catch (error) {
    blockers.push("Workspace " + migrated.slug + ": verification could not run (" + safeReason(error) + ").");
    return [];
  }
}
