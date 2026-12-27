import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { wizardStateSchema } from "./schemas";

/** The documents a saved batch will make, by company. */
export interface DraftDocuments {
  /** name is null while no company is chosen. */
  companies: { id: string; name: string | null; documents: { id: string; name: string }[] }[];
  total: number;
  /** Those of the companies left out here. */
  more: number;
}

const GONE = "no longer available";
const MOST = 60;

// One of the person's own unfinished batches, opened in the list: its companies and the documents of each. How each stands is read apart (load-draft-states.ts), for that takes longer. Nothing typed in it is read out. A big batch
// shows its first companies, whole, and says how many documents are left.
export async function loadDraftDocuments(ctx: Ctx, draftId: string): Promise<DraftDocuments> {
  await requirePermission(ctx, "generation", "read");
  const db = getScopedDb(ctx);
  const row = ctx.userId === null ? null : await db.generationWizardDraft.findFirst({ where: { id: draftId, userId: ctx.userId }, select: { state: true } });
  const read = row && wizardStateSchema.omit({ wording: true }).safeParse(row.state);
  if (!read?.success) throw new NotFoundError("This draft is not there any more. Reload the page.");
  const state = read.data;
  const [companies, templates] = await Promise.all([
    db.company.findMany({ where: { id: { in: state.companyIds } }, select: { id: true, name: true } }),
    db.documentTemplate.findMany({ where: { id: { in: state.templateIds } }, select: { id: true, name: true } }),
  ]);
  const nameOf = (from: readonly { id: string; name: string }[], id: string, what: string) => from.find((one) => one.id === id)?.name ?? what + " " + GONE;
  const documents = state.templateIds.map((id) => ({ id, name: nameOf(templates, id, "A template") }));
  const all = state.companyIds.length === 0 ? [{ id: "", name: null, documents }] : state.companyIds.map((id) => ({ id, name: nameOf(companies, id, "A company"), documents }));
  const shown = all.slice(0, Math.max(1, Math.floor(MOST / Math.max(1, state.templateIds.length))));
  const total = all.length * state.templateIds.length;
  return { companies: shown, total, more: total - shown.length * state.templateIds.length };
}
