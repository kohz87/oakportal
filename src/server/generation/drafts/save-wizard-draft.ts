import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit/write-audit";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildDraftTitle } from "./build-draft-title";
import { saveWizardDraftSchema } from "./schemas";

// Saves the wizard as a draft owned by the signed-in person. With an id it replaces their own draft; otherwise it makes a new one.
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
    const existing = data.id ? await tx.generationWizardDraft.findFirst({ where: { id: data.id, userId }, select: { id: true } }) : null;
    if (data.id && !existing) throw new NotFoundError("Draft not found.");
    const fields = { title, step: data.state.step, state: toInputJson(data.state) };
    const row = existing
      ? await tx.generationWizardDraft.update({ where: { id: existing.id }, data: fields })
      : await tx.generationWizardDraft.create({ data: { ...fields, workspaceId: ctx.workspaceId, userId } });
    await writeAudit(tx, ctx, {
      action: existing ? "WIZARD_DRAFT_UPDATED" : "WIZARD_DRAFT_SAVED",
      resource: "generation",
      resourceId: row.id,
      summary: "Saved a generation draft: " + title,
      after: { step: row.step, templates: data.state.templateIds.length, companies: data.state.companyIds.length },
    });
    return { id: row.id, title: row.title, updatedAt: row.updatedAt };
  });
}
