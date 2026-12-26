import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit/write-audit";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildDraftTitle } from "./build-draft-title";
import { saveWizardDraftSchema } from "./schemas";

// The page saves by itself while somebody types: that is told once in this time, unless the step or the choices changed.
const AUDIT_EVERY_MS = 600_000;

// Saves the wizard as a draft owned by the signed-in person. With an id it replaces their own draft, unless another window saved it since seenAt; otherwise it makes a new one.
// A person's drafts are their own working copy, so saving and deleting them needs the same permission as starting a batch (generation: create).
export async function saveWizardDraft(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveWizardDraftSchema, input);
  if (ctx.userId === null || ctx.actor !== "person") throw new PermissionError("Sign in to save a draft.");
  const userId = ctx.userId;
  await requirePermission(ctx, "generation", "create");
  const db = getScopedDb(ctx);
  const templates = data.state.templateIds.length
    ? await db.documentTemplate.findMany({ where: { id: { in: data.state.templateIds }, deletedAt: null }, select: { id: true, name: true } })
    : [];
  const names = data.state.templateIds.flatMap((id) => templates.filter((template) => template.id === id).map((template) => template.name));
  const title = buildDraftTitle(names, data.state.templateIds.length, data.state.companyIds.length);
  return db.$transaction(async (tx) => {
    const existing = data.id ? await tx.generationWizardDraft.findFirst({ where: { id: data.id, userId }, select: { id: true, step: true, title: true, updatedAt: true } }) : null;
    if (data.id && !existing) throw new NotFoundError("Draft not found.");
    if (existing && data.seenAt && existing.updatedAt.toISOString() !== new Date(data.seenAt).toISOString()) throw new ConflictError("This draft was changed in another window. Reload the page to go on with it as it is now.");
    const fields = { title, step: data.state.step, state: toInputJson(data.state) };
    if (existing) {
      const { count } = await tx.generationWizardDraft.updateMany({ where: { id: existing.id, userId, updatedAt: existing.updatedAt }, data: fields });
      if (count !== 1) throw new ConflictError("This draft was changed in another window. Reload the page to go on with it as it is now.");
    }
    const row = existing
      ? await tx.generationWizardDraft.findFirstOrThrow({ where: { id: existing.id, userId } })
      : await tx.generationWizardDraft.create({ data: { ...fields, workspaceId: ctx.workspaceId, userId } });
    const told = existing !== null && existing.step === fields.step && existing.title === title ? await tx.auditLog.findFirst({ where: { resource: "generation", resourceId: row.id, at: { gte: new Date(Date.now() - AUDIT_EVERY_MS) } }, select: { id: true } }) : null;
    if (!told) await writeAudit(tx, ctx, {
      action: existing ? "WIZARD_DRAFT_UPDATED" : "WIZARD_DRAFT_SAVED",
      resource: "generation",
      resourceId: row.id,
      summary: "Saved a generation draft: " + title,
      after: { step: row.step, templates: data.state.templateIds.length, companies: data.state.companyIds.length },
    });
    return { id: row.id, title: row.title, updatedAt: row.updatedAt };
  });
}
