import { clearSignInMailCache } from "@/lib/mail/clear-sign-in-mail-cache";
import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { encryptText } from "@/lib/crypto/encrypt-text";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { aiModelIdsOf } from "./ai-model-ids-of";
import { assertPersonConnector } from "./assert-person-connector";
import { assertSignInAddress } from "./assert-sign-in-address";
import { assertSignInAfterChange } from "./assert-sign-in-after-change";
import { assertSignInTenant } from "./assert-sign-in-tenant";
import { assertSecretReentered } from "./assert-secret-reentered";
import { assertRequiredSecrets } from "./assert-required-secrets";
import type { ConnectorDto } from "./connector-dto";
import { CONNECTOR_TYPE_LABELS, DEFAULT_PROVIDER, PROVIDER_NAMES } from "./provider-labels";
import { CONNECTOR_VALUE_SCHEMAS } from "./provider-schemas";
import { listConnectorModelIds } from "./list-connector-model-ids";
import { loadConnectorRow } from "./load-connector-row";
import { mailboxOfConfig } from "./mailbox-of-config";
import { mergeConnectorValues } from "./merge-connector-values";
import { readConnectorConfig } from "./read-connector-config";
import { redactConnectorConfig } from "./redact-connector-config";
import { SECRET_KEYS } from "./secret-keys";
import { upsertConnectorSchema } from "./schemas";
import { toConnectorDto } from "./to-connector-dto";

// Creates or changes a connector's settings. Secrets are encrypted; a blank secret keeps the saved one.
export async function upsertConnector(ctx: Ctx, input: unknown): Promise<ConnectorDto> {
  const req = parseOrThrow(upsertConnectorSchema, input);
  assertPersonConnector(ctx);
  await requirePermission(ctx, "connectors", req.id ? "update" : "create");
  if (req.type === "ACCOUNTING") throw new ValidationError("Accounting connectors are planned and cannot be set up yet.");
  if (req.type === "STORAGE") throw new ValidationError("File storage connectors are not set up here yet.");

  const requestedName = typeof req.values.name === "string" ? req.values.name.trim() : "";
  if (requestedName.length > 80) {
    throw new ValidationError("Some fields are invalid", { name: ["Use 80 characters or fewer."] });
  }
  const schema = CONNECTOR_VALUE_SCHEMAS[req.type];
  const incoming = parseOrThrow(schema, req.values) as Record<string, unknown>;
  const existingRow = req.id ? await loadConnectorRow(ctx, req.id) : null;
  if (existingRow && existingRow.type !== req.type) {
    throw new ValidationError("This connector was saved as another type.");
  }
  const savedConfig = existingRow ? readConnectorConfig(existingRow.id, existingRow.configEncrypted) : {};
  assertSecretReentered(req.type, incoming, savedConfig);
  const merged = mergeConnectorValues(req.type, incoming, savedConfig);
  assertRequiredSecrets(req.type, merged);
  const stored = parseOrThrow(schema, merged) as Record<string, unknown>;
  // Microsoft 365 sign-in: refused when it is being switched on and the site is not on an https (or localhost) address, and whenever it ends up on with a tenant that is not a GUID.
  if (req.type === "SHAREPOINT" && stored.signInEnabled === true) {
    if (savedConfig.signInEnabled !== true) assertSignInAddress();
    assertSignInTenant(String(stored.tenantId));
  }

  const provider = req.type === "AI" ? String(stored.provider) : DEFAULT_PROVIDER[req.type];
  const name = requestedName || PROVIDER_NAMES[provider] || CONNECTOR_TYPE_LABELS[req.type];
  const replaced = SECRET_KEYS[req.type].filter((key) => typeof incoming[key] === "string" && incoming[key] !== "");
  const data = { name, provider, configEncrypted: encryptText(JSON.stringify(stored)) };
  // The entry this workspace would sign in with after the save must match the other workspaces' (the same rule on switch on, switch off and make default).
  if (req.type === "SHAREPOINT") await assertSignInAfterChange(ctx, { kind: "save", connectorId: existingRow?.id ?? null, configEncrypted: data.configEncrypted });
  const modelIds = req.type === "AI" ? aiModelIdsOf(stored as { defaultModel: string; purposeModels: Record<string, string> }) : [];

  const row = await getScopedDb(ctx).$transaction(async (tx) => {
    // The first AI connector becomes the default, so the features find it without a second step. Other types are never made default by a save,
    // so creating one cannot start sending mail or change sign-in by itself.
    const firstOfType = !existingRow && req.type === "AI" && (await tx.connector.count({ where: { type: req.type } })) === 0;
    const connector = existingRow
      ? await tx.connector.update({ where: { id: existingRow.id }, data })
      : await tx.connector.create({ data: { ...data, workspaceId: ctx.workspaceId, type: req.type, isDefault: firstOfType } });
    if (req.type === "AI") {
      await tx.connectorModelConfig.deleteMany({ where: { connectorId: connector.id, modelId: { notIn: modelIds } } });
      for (const modelId of modelIds) {
        const found = await tx.connectorModelConfig.findFirst({ where: { connectorId: connector.id, modelId } });
        if (!found) {
          await tx.connectorModelConfig.create({
            data: { workspaceId: ctx.workspaceId, connectorId: connector.id, modelId, isEnabled: true },
          });
        }
      }
    }
    // A saved link belongs to the old mailbox, so a new address starts its folders again from the look-back window. The rows are deleted (not
    // blanked): a sync that is running then finds its row gone and stops, instead of writing the old mailbox's next page back.
    if (existingRow && req.type === "SHAREPOINT" && mailboxOfConfig(savedConfig) !== mailboxOfConfig(stored)) {
      await tx.mailboxSyncState.deleteMany({ where: { connectorId: connector.id } });
    }
    await writeAudit(tx, ctx, {
      action: existingRow ? "CONNECTOR_UPDATED" : "CONNECTOR_CREATED",
      resource: "connectors",
      resourceId: connector.id,
      summary: (existingRow ? "Changed " : "Set up ") + name + (replaced.length > 0 ? " (secret saved)" : "") + (firstOfType ? " (default)" : ""),
      before: existingRow
        ? (redactConnectorConfig(req.type, savedConfig).values as Prisma.InputJsonObject)
        : undefined,
      after: {
        ...(redactConnectorConfig(req.type, stored).values as Prisma.InputJsonObject),
        secretsReplaced: replaced,
      },
    });
    return connector;
  });
  clearSignInMailCache();
  return toConnectorDto(row, await listConnectorModelIds(ctx, row.id));
}
