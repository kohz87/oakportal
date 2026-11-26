import type { MigrationContext } from "../../migrate/context/types";
import { countWorkspaceRows } from "../target/count-workspace-rows";
import type { ReportExpectation, TableVerification } from "../types";
import { emptyTableVerification } from "./empty-table-verification";

// Memberships are derived (one per user, highest role), not copied row by row, so only the count is checked.
export async function verifyMemberships(ctx: MigrationContext, expectation: ReportExpectation | null): Promise<TableVerification> {
  const tv = emptyTableVerification("identity", "Membership", expectation, expectation?.read ?? 0);
  const rows = await countWorkspaceRows(ctx.target, "Membership", ctx.workspaceId);
  tv.workspaceRows = rows;
  tv.matched = rows;
  tv.verifiedWritable = rows;
  if (expectation === null) {
    tv.findings.push({ table: "Membership", id: null, field: "count", kind: "no-report", source: null, target: null, note: "no migrator report has this table, so its count was not checked" });
  } else if (rows !== expectation.written) {
    tv.findings.push({ table: "Membership", id: null, field: "count", kind: "count", source: null, target: String(rows), note: "the workspace has " + rows + " memberships; the report wrote " + expectation.written });
  }
  return tv;
}
