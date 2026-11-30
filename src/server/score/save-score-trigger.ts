import { isIP } from "node:net";
import type { Ctx } from "@/lib/ctx/types";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { isHttpsOrLoopback } from "@/server/connectors/is-https-or-loopback";
import { assertScoreHost } from "@/lib/score/assert-score-host";
import { decodeWebhookSecret } from "@/lib/score/decode-webhook-secret";
import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import { assertScorePerson } from "./assert-score-person";
import { saveScoreTriggerSchema } from "./schemas";
import { toTriggerView } from "./to-trigger-view";

// Admin only (mcp:update). Saves the address and enables or disables one trigger. The secret is sealed with
// ENCRYPTION_KEY. Changing the address needs the secret entered again, so the old secret never goes to a new address.
export async function saveScoreTrigger(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveScoreTriggerSchema, input);
  assertScorePerson(ctx);
  await requirePermission(ctx, "mcp", "update");
  const url = data.triggerUrl;
  if (!isHttpsOrLoopback(url)) {
    throw new ValidationError("Check the trigger address.", { triggerUrl: ["Use https, or http on this machine."] });
  }
  if (data.secret !== "") {
    try {
      decodeWebhookSecret(data.secret);
    } catch (err) {
      throw new ValidationError("Check the secret.", {
        secret: [err instanceof Error ? err.message : "The secret is not valid."],
      });
    }
  }
  const scoped = getScopedDb(ctx);
  const saved = await scoped.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"score-trigger:" + ctx.workspaceId + ":" + data.kind}))`;
    const existing = await tx.scoreTrigger.findFirst({ where: { kind: data.kind } });
    const urlChanged = existing !== null && existing.triggerUrl !== url;
    // The same host rule as a send, for an address written as an IP (no DNS at save time): a LAN address saves only when its
    // https origin is listed in SCORE_TRIGGER_ORIGINS. A name is checked when it is called. Skipped when the address is the
    // stored one or the trigger is being switched off, so an Admin can still quiet a trigger whose origin was later unlisted.
    if (data.enabled && existing?.triggerUrl !== url && isIP(new URL(url).hostname.replace(/^\[(.*)\]$/, "$1")) !== 0) {
      try {
        await assertScoreHost(new URL(url));
      } catch (err) {
        throw new ValidationError("Check the trigger address.", {
          triggerUrl: [err instanceof Error ? err.message : "This address is not allowed for Score."],
        });
      }
    }
    if (!existing && data.secret === "") throw new ValidationError("Enter the secret that Score shows for this trigger.");
    if (urlChanged && data.secret === "") {
      throw new ConflictError("Enter the secret again because the trigger address changed.");
    }
    const secretEncrypted = data.secret !== "" ? encryptText(data.secret) : existing!.secretEncrypted;
    const row = existing
      ? await tx.scoreTrigger.update({
          where: { id: existing.id },
          data: { triggerUrl: url, secretEncrypted, enabled: data.enabled, updatedById: ctx.userId },
        })
      : await tx.scoreTrigger.create({
          data: {
            workspaceId: ctx.workspaceId,
            kind: data.kind,
            triggerUrl: url,
            secretEncrypted,
            enabled: data.enabled,
            updatedById: ctx.userId,
          },
        });
    await writeAudit(tx, ctx, {
      action: "SCORE_TRIGGER_SAVED",
      resource: "mcp",
      resourceId: row.id,
      summary: (existing ? "Updated" : "Set up") + " the " + SCORE_TRIGGER_LABELS[data.kind] + " trigger for Score",
      before: existing ? { triggerUrl: existing.triggerUrl, enabled: existing.enabled } : undefined,
      after: { kind: data.kind, triggerUrl: url, enabled: data.enabled, secretChanged: data.secret !== "" },
    });
    return row;
  });
  return toTriggerView(saved);
}
