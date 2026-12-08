import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonConnector } from "./assert-person-connector";
import type { ConnectorTestResultDto } from "./connector-dto";
import { loadConnectorRow } from "./load-connector-row";
import { mailGoesThrough } from "./mail-goes-through";
import { readConnectorConfig } from "./read-connector-config";
import { recordConnectorTest } from "./record-connector-test";
import { runConnectorTest } from "./run-connector-test";
import { testConnectorSchema } from "./schemas";

// Tests a saved connector and records the result. The result never echoes a secret.
export async function testConnector(ctx: Ctx, input: unknown): Promise<ConnectorTestResultDto> {
  const req = parseOrThrow(testConnectorSchema, input);
  assertPersonConnector(ctx);
  await requirePermission(ctx, "connectors", "update");
  const row = await loadConnectorRow(ctx, req.connectorId);
  if (row.type === "ACCOUNTING" || row.status === "PLANNED") {
    throw new ConflictError("Planned connectors cannot be tested yet.");
  }
  const config = readConnectorConfig(row.id, row.configEncrypted);
  // The test email is a real send, so it runs only when real mail would use this connector.
  const realMailUsesThis = row.type !== "SHAREPOINT" || !req.testRecipient || (await mailGoesThrough(ctx, row.id));
  const outcome = await runConnectorTest(row.type, config, req.testRecipient, realMailUsesThis);
  return recordConnectorTest(ctx, row, outcome);
}
