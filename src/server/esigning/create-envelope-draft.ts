import { writeAudit } from "@/lib/audit/write-audit";
import { getEsigningCcEmails } from "@/lib/workspace/get-esigning-cc-emails";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addAlwaysCc } from "./add-always-cc";
import { generateCertificateId } from "./generate-certificate-id";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { personUserId } from "./person-user-id";
import { createEnvelopeDraftSchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

const MAX_ATTEMPTS = 3;

// Starts a draft envelope, optionally for a company (null means ad hoc). The certificate id is retried on a clash.
// A caller that must never make two gives the id (batchEnvelopeId): the database then takes the first one only. instead and fill run in its transaction, before and after the row is
// written: instead takes the caller's locks and may name an envelope that is there already, fill puts something in the new one, so that an empty one never stays.
export async function createEnvelopeDraft(
  ctx: Ctx,
  input: unknown,
  options: { id?: string; instead?: (tx: ScopedTx) => Promise<string | null>; fill?: (tx: ScopedTx, envelopeId: string) => Promise<void> } = {},
): Promise<{ envelopeId: string; isNew: boolean }> {
  const data = parseOrThrow(createEnvelopeDraftSchema, input);
  // The prepare_envelope act ctx carries the token creator's id, so the draft is theirs.
  const userId = agentActPasses(ctx, "prepare_envelope") && ctx.userId !== null ? ctx.userId : personUserId(ctx, "create envelopes");
  await requirePermission(ctx, "esigning", "create");
  const scoped = getScopedDb(ctx);
  if (data.companyId) {
    const company = await scoped.company.findFirst({
      where: { id: data.companyId, deletedAt: null },
      select: { id: true },
    });
    if (!company) throw new ValidationError("Choose a company in this workspace.", { companyId: ["Company not found."] });
  }
  const alwaysCc = await getEsigningCcEmails(ctx.workspaceId);
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await scoped.$transaction(async (tx) => {
        const there = await options.instead?.(tx);
        if (there) return { envelopeId: there, isNew: false };
        const row = await tx.esigningEnvelope.create({
          data: {
            ...(options.id ? { id: options.id } : {}),
            workspaceId: ctx.workspaceId,
            companyId: data.companyId,
            createdById: userId,
            title: data.title,
            message: data.message,
            status: "DRAFT",
            // Its signers are told apart by record and never by name; a draft without this is from before (findUnsureSigners).
            metadata: { peopleBy: "record" },
            certificateId: generateCertificateId(),
          },
          select: { id: true },
        });
        await addAlwaysCc(tx, ctx, row.id, alwaysCc);
        await writeAudit(tx, ctx, {
          action: "ESIGNING_ENVELOPE_CREATED",
          resource: "esigning",
          resourceId: row.id,
          summary: "Started envelope " + data.title,
        });
        await writeEnvelopeEvent(tx, ctx, { envelopeId: row.id, action: "CREATED" });
        await options.fill?.(tx, row.id);
        return { envelopeId: row.id, isNew: true };
      });
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === "P2002" && options.id && (await scoped.esigningEnvelope.count({ where: { id: options.id } })) > 0) throw new ConflictError("This envelope is being made already. Wait a moment and try again.");
      if (code === "P2002" && attempt < MAX_ATTEMPTS) continue;
      throw err;
    }
  }
}
