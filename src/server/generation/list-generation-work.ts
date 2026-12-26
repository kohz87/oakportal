import type { Ctx } from "@/lib/ctx/types";
import { clampPage } from "@/lib/sort/clamp-page";
import type { SortState } from "@/lib/sort/sort-types";
import { countGeneratedDocuments } from "./count-generated-documents";
import { countListedGeneratedDocuments } from "./count-listed-generated-documents";
import { hasOlderWizardDrafts } from "./drafts/has-older-wizard-drafts";
import { listWizardDrafts } from "./drafts/list-wizard-drafts";
import type { GeneratedListFilters } from "./generated-list-where";
import { listGeneratedDocuments } from "./list-generated-documents";

// One page of the list of documents: the made ones, and among them as drafts the person's own generations that have made nothing yet, all in one order. The counts by status and the total
// have both. One batch's documents are only made ones. Counted first, so a page past the end reads the last one. hasOlderDrafts: the person has more drafts than are listed, which the page says.
export async function listGenerationWork(ctx: Ctx, { page: asked, limit, sort, ...filters }: GeneratedListFilters & { page: number; limit: number; sort?: SortState }) {
  const { companyId, batchId, status, q } = filters;
  const [made, counts, unfinished] = await Promise.all([countListedGeneratedDocuments(ctx, filters), countGeneratedDocuments(ctx, batchId, companyId), batchId ? [] : listWizardDrafts(ctx, { companyId })]);
  const hasDrafts = !batchId && (status === "all" || status === "DRAFT");
  const drafts = !hasDrafts ? [] : q ? await listWizardDrafts(ctx, { companyId, q }) : unfinished;
  const total = made + drafts.length;
  const page = clampPage(asked, total, limit);
  const rows = await listGeneratedDocuments(ctx, { ...filters, page, limit, sort }, drafts);
  const hasOlderDrafts = hasDrafts && (await hasOlderWizardDrafts(ctx));
  return { rows, total, page, hasOlderDrafts, counts: { ...counts, all: counts.all + unfinished.length, DRAFT: counts.DRAFT + unfinished.length } };
}
