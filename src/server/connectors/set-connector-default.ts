import { clearSignInMailCache } from "@/lib/mail/clear-sign-in-mail-cache";
import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertSignInAfterChange } from "./assert-sign-in-after-change";
import { assertPersonConnector } from "./assert-person-connector";
import { connectorDisplayName } from "./connector-display-name";
import type { ConnectorDto } from "./connector-dto";
import { listConnectorModelIds } from "./list-connector-model-ids";
import { loadConnectorRow } from "./load-connector-row";
import { CONNECTOR_TYPE_LABELS } from "./provider-labels";
import { connectorIdSchema } from "./schemas";
import { toConnectorDto } from "./to-connector-dto";

// Makes one enabled connector the default of its type. The previous default is cleared in the same transaction.
export async function setConnectorDefault(ctx: Ctx, input: unknown): Promise<ConnectorDto> {
  const { connectorId } = parseOrThrow(connectorIdSchema, input);
  assertPersonConnector(ctx);
  await requirePermission(ctx, "connectors", "update");
  const row = await loadConnectorRow(ctx, connectorId);
  if (row.type === "ACCOUNTING" || row.status === "PLANNED") {
    throw new ConflictError("Planned connectors cannot be the default yet.");
  }
  if (row.status !== "ENABLED") throw new ConflictError("Enable the connector before making it the default.");
  if (row.type === "SHAREPOINT") await assertSignInAfterChange(ctx, { kind: "default", connectorId: row.id });
  const updated = await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.connector.updateMany({
      where: { type: row.type, isDefault: true, id: { not: row.id } },
      data: { isDefault: false },
    });
    const next = await tx.connector.update({ where: { id: row.id }, data: { isDefault: true } });
    await writeAudit(tx, ctx, {
      action: "CONNECTOR_DEFAULT_SET",
      resource: "connectors",
      resourceId: row.id,
      summary: "Made " + connectorDisplayName(row.name) + " the default " + CONNECTOR_TYPE_LABELS[row.type] + " connector",
    });
    return next;
  });
  clearSignInMailCache();
  return toConnectorDto(updated, await listConnectorModelIds(ctx, row.id));
}
