import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { SCORE_TRIGGER_LABELS, SCORE_WORK_KINDS } from "@/lib/score/trigger-kinds";
import { assertScorePerson } from "./assert-score-person";
import { assertTriggerAddressAllowed } from "./assert-trigger-address-allowed";
import { shareWorkTriggerSchema } from "./schemas";
import { toTriggerView } from "./to-trigger-view";

// "Use for all work kinds" (Admin, mcp:update): copies one work row's address and secret to the other work rows and switches
// them on, so the six work kinds can share one Score trigger. The secret is read and sealed again here on the server and
// never reaches the browser; each row keeps its own sealed copy (a fresh IV), so changing one row later never touches another.
// Ask Score is not a work kind and is never read or written. A row that already matches is left alone and not audited.
export async function shareWorkTrigger(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(shareWorkTriggerSchema, input);
  assertScorePerson(ctx);
  await requirePermission(ctx, "mcp", "update");
  const scoped = getScopedDb(ctx);
  return scoped.$transaction(async (tx) => {
    // The same per-kind locks saveScoreTrigger takes, always in list order, so a copy and a save of one row are serialised.
    for (const kind of SCORE_WORK_KINDS) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"score-trigger:" + ctx.workspaceId + ":" + kind}))`;
    }
    const source = await tx.scoreTrigger.findFirst({ where: { kind: data.kind } });
    if (!source) throw new ValidationError("Set up this trigger with its address and secret first.");
    // A switched-off source would leave the other rows on while it stays off, so it must be switched on first.
    if (!source.enabled) throw new ValidationError("Switch this trigger on first, then copy it.");
    let secret: string;
    try {
      secret = decryptText(source.secretEncrypted);
    } catch {
      throw new ValidationError("The saved Score secret cannot be read. Enter it again in Setup › MCP.");
    }
    // Same host rule as saving: the address is going onto rows that are switched on.
    await assertTriggerAddressAllowed(source.triggerUrl);
    const changed = [];
    for (const kind of SCORE_WORK_KINDS) {
      if (kind === data.kind) continue;
      const existing = await tx.scoreTrigger.findFirst({ where: { kind } });
      if (existing) {
        let sameSecret = false;
        try {
          sameSecret = decryptText(existing.secretEncrypted) === secret;
        } catch {
          sameSecret = false;
        }
        if (sameSecret && existing.triggerUrl === source.triggerUrl && existing.enabled) continue;
      }
      const secretEncrypted = encryptText(secret);
      const row = existing
        ? await tx.scoreTrigger.update({
            where: { id: existing.id },
            data: {
              triggerUrl: source.triggerUrl,
              secretEncrypted,
              enabled: true,
              updatedById: ctx.userId,
              ...(existing.triggerUrl !== source.triggerUrl ? { lastCalledAt: null, lastStatus: null } : {}),
            },
          })
        : await tx.scoreTrigger.create({
            data: {
              workspaceId: ctx.workspaceId,
              kind,
              triggerUrl: source.triggerUrl,
              secretEncrypted,
              enabled: true,
              updatedById: ctx.userId,
            },
          });
      // The audit row names the kinds and the address only. The secret is never written.
      await writeAudit(tx, ctx, {
        action: "SCORE_TRIGGER_SAVED",
        resource: "mcp",
        resourceId: row.id,
        summary: "Copied the " + SCORE_TRIGGER_LABELS[data.kind] + " trigger address and secret to the " + SCORE_TRIGGER_LABELS[kind] + " trigger for Score",
        before: existing ? { triggerUrl: existing.triggerUrl, enabled: existing.enabled } : undefined,
        after: { kind, copiedFrom: data.kind, triggerUrl: source.triggerUrl, enabled: true, secretChanged: true },
      });
      changed.push(toTriggerView(row));
    }
    return changed;
  });
}
