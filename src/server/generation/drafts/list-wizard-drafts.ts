import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { draftStep } from "./draft-step";
import { oneOrCount } from "./one-or-count";
import { wizardStateSchema } from "./schemas";
import { WIZARD_DRAFT_LIST_LIMIT } from "./wizard-draft-limit";

/** A generation that was begun and has made nothing yet, as a row of the list of documents. */
export type UnfinishedGeneration = {
  id: string;
  title: string;
  status: "DRAFT";
  companyId: null;
  /** The company, or how many there are; "" when none is chosen yet. */
  companyName: string;
  templateName: string;
  createdByName: string;
  finalizedAt: null;
  signedAt: null;
  updatedAt: Date;
  /** Of the three steps the page has now. */
  step: number;
  /** How many documents it will make: each template for each company, or for one while none is chosen. */
  documentCount: number;
};

// The signed-in person's own unfinished generations in this workspace, newest first: those with a company when one is given, and those whose title, company or template has the words of q.
// Other people's are never listed, and nothing typed in them is read out.
export async function listWizardDrafts(ctx: Ctx, { companyId, q = "" }: { companyId?: string; q?: string } = {}): Promise<UnfinishedGeneration[]> {
  await requirePermission(ctx, "generation", "read");
  if (ctx.userId === null) return [];
  const db = getScopedDb(ctx);
  const rows = await db.generationWizardDraft.findMany({ where: { userId: ctx.userId }, orderBy: [{ updatedAt: "desc" }, { id: "asc" }], take: WIZARD_DRAFT_LIST_LIMIT });
  // The text of the documents is not looked at for a list.
  const listed = wizardStateSchema.omit({ wording: true });
  const drafts = rows.flatMap((row) => {
    const parsed = listed.safeParse(row.state);
    return parsed.success && (!companyId || parsed.data.companyIds.includes(companyId)) ? [{ row, state: parsed.data }] : [];
  });
  if (drafts.length === 0) return [];
  const [companies, templates, people] = await Promise.all([
    db.company.findMany({ where: { id: { in: drafts.flatMap(({ state }) => state.companyIds) } }, select: { id: true, name: true } }),
    db.documentTemplate.findMany({ where: { id: { in: drafts.flatMap(({ state }) => state.templateIds) } }, select: { id: true, name: true } }),
    loadUserNames(ctx, [ctx.userId]),
  ]);
  const names = (from: readonly { id: string; name: string }[], ids: readonly string[]) => ids.flatMap((id) => from.find((one) => one.id === id)?.name ?? []);
  const term = q.trim().toLowerCase();
  return drafts.flatMap(({ row, state }) => {
    const [ofCompanies, ofTemplates] = [names(companies, state.companyIds), names(templates, state.templateIds)];
    if (term && ![row.title, ...ofCompanies, ...ofTemplates].some((name) => name.toLowerCase().includes(term))) return [];
    return [
      {
        id: row.id,
        title: row.title,
        status: "DRAFT" as const,
        companyId: null,
        companyName: oneOrCount(ofCompanies, "companies"),
        templateName: oneOrCount(ofTemplates, "templates"),
        createdByName: people.get(row.userId) ?? "",
        finalizedAt: null,
        signedAt: null,
        updatedAt: row.updatedAt,
        step: draftStep(state),
        documentCount: state.templateIds.length * Math.max(1, state.companyIds.length),
      },
    ];
  });
}
