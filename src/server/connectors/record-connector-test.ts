import type { Connector } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { connectorDisplayName } from "./connector-display-name";
import type { ConnectorTestResultDto } from "./connector-dto";
import type { ConnectorTestOutcome } from "./connector-test-outcome";

// Stores the test result on the connector, adds a usage row, and writes the audit entry. Holds no secrets.
export async function recordConnectorTest(
  ctx: Ctx,
  row: Connector,
  outcome: ConnectorTestOutcome,
): Promise<ConnectorTestResultDto> {
  const status = outcome.ok ? "PASSED" : "FAILED";
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.connector.update({
      where: { id: row.id },
      data: { lastTestedAt: new Date(), lastTestStatus: status, lastTestMessage: outcome.message },
    });
    await tx.connectorUsageLog.create({
      data: {
        workspaceId: ctx.workspaceId,
        connectorId: row.id,
        userId: ctx.userId,
        model: "connection-test",
        provider: row.provider,
        operation: "test",
        success: outcome.ok,
        errorMessage: outcome.ok ? null : outcome.message,
      },
    });
    await writeAudit(tx, ctx, {
      action: "CONNECTOR_TESTED",
      resource: "connectors",
      resourceId: row.id,
      summary: "Tested " + connectorDisplayName(row.name) + ": " + (outcome.ok ? "passed" : "failed"),
    });
  });
  return { ok: outcome.ok, status, message: outcome.message };
}
