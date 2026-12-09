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
import { setConnectorEnabledSchema } from "./schemas";
import { toConnectorDto } from "./to-connector-dto";

// Switches a connector on or off. A disabled connector is never used, and it stops being the default.
export async function setConnectorEnabled(ctx: Ctx, input: unknown): Promise<ConnectorDto> {
  const req = parseOrThrow(setConnectorEnabledSchema, input);
  assertPersonConnector(ctx);
  await requirePermission(ctx, "connectors", "update");
  const row = await loadConnectorRow(ctx, req.connectorId);
  if (row.type === "ACCOUNTING" || row.status === "PLANNED") {
    throw new ConflictError("Planned connectors cannot be switched on yet.");
  }
  if (row.type === "SHAREPOINT") await assertSignInAfterChange(ctx, { kind: req.enabled ? "enable" : "disable", connectorId: row.id });
  const status = req.enabled ? "ENABLED" : "DISABLED";
  const updated = await getScopedDb(ctx).$transaction(async (tx) => {
    const next = await tx.connector.update({
      where: { id: row.id },
      data: { status, ...(req.enabled ? {} : { isDefault: false }) },
    });
    await writeAudit(tx, ctx, {
      action: req.enabled ? "CONNECTOR_ENABLED" : "CONNECTOR_DISABLED",
      resource: "connectors",
      resourceId: row.id,
      summary: (req.enabled ? "Switched on " : "Switched off ") + connectorDisplayName(row.name),
    });
    return next;
  });
  clearSignInMailCache();
  return toConnectorDto(updated, await listConnectorModelIds(ctx, row.id));
}
