import type { PrismaClient } from "@/generated/prisma/client";
import type { SourceFilesPort, SourcePort } from "../migrate/source/source-port";
import { buildVerifyContext } from "./context/build-verify-context";
import { loadTargetWorkspace } from "./context/load-target-workspace";
import { buildVerifyReport } from "./output/build-verify-report";
import type { VerifyReport } from "./output/report-types";
import { allTableSpecs } from "./specs/all-table-specs";
import { verifyMemberships } from "./table/verify-memberships";
import { verifyTable } from "./table/verify-table";
import { loadCarriedUsers } from "./context/load-carried-users";
import { loadLiveAccountCodes } from "./target/load-live-account-codes";
import type { ReportExpectation, TableVerification } from "./types";

export interface WorkspaceVerificationInput {
  source: SourcePort;
  files: SourceFilesPort | null;
  target: PrismaClient;
  slug: string;
  tenantId: string;
  showMasked: boolean;
  /** Each table's numbers from the migrator run being checked. */
  expectations: Map<string, ReportExpectation>;
}

// Checks one copied workspace against the source, table by table. Reads both sides and writes to neither; the caller owns them.
export async function runWorkspaceVerification(input: WorkspaceVerificationInput): Promise<VerifyReport> {
  const workspace = await loadTargetWorkspace(input.target, input.slug, input.tenantId);
  const ctx = buildVerifyContext({
    source: input.source,
    files: input.files,
    target: input.target,
    workspaceId: workspace.id,
    sourceTenantId: input.tenantId,
    showMasked: input.showMasked,
  });
  await loadCarriedUsers(ctx);
  for (const code of await loadLiveAccountCodes(input.source, input.tenantId)) ctx.liveAccountCodes.add(code);
  const tables: TableVerification[] = [];
  for (const { module, spec } of allTableSpecs()) {
    tables.push(await verifyTable(ctx, module, spec, input.expectations.get(spec.label ?? spec.target) ?? null));
  }
  tables.push(await verifyMemberships(ctx, input.expectations.get("Membership") ?? null));
  return buildVerifyReport({
    generatedAt: new Date().toISOString(),
    slug: input.slug,
    workspaceId: workspace.id,
    sourceTenantId: input.tenantId,
    tables,
  });
}
