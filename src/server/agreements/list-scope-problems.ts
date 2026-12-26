import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { mayTakeScope } from "@/lib/templates/word-section/may-take-scope";
import { scopeAgeText } from "@/lib/templates/word-section/scope-age-text";
import { agreementServiceHtml } from "@/server/generation/agreement/agreement-service-html";
import { loadScopeWordings } from "@/server/generation/agreement/load-scope-wordings";
import { loadAgreementRow } from "./load-agreement-row";

// tryAgain: a Word file could not be read just now, so nothing is offered yet. inBin: the section is in the recycle bin. offer: the wording Setup has now, filled in for the service (safe HTML), and how much later it is (age). mayTake: whether this agreement may take it (mayTakeScope).
export type ScopeProblem = { itemId: string; service: string; problem: string; tryAgain: boolean; sectionId: string; inBin: boolean; mayTake: boolean; offer: { version: number; age: string; html: string } | null };

// The services of an agreement whose scope of work cannot print, with why and what Setup has instead. None for an agreement that is not there.
export async function listScopeProblems(ctx: Ctx, agreementId: string): Promise<ScopeProblem[]> {
  await requirePermission(ctx, "billing", "read");
  const row = await loadAgreementRow(ctx, agreementId);
  if (!row) return [];
  const wordings = await loadScopeWordings(ctx, row.items);
  const names = new Map(row.entities.map((entity) => [entity.companyId, entity.nameSnapshot]));
  return row.items.flatMap((item) => {
    const wording = wordings.get(item.id);
    if (!wording || !("problem" in wording)) return [];
    const { problem, isLost, tryAgain, sectionId, inBin, offer } = wording;
    const companies = item.entityLinks.flatMap(({ agreementEntity }) => names.get(agreementEntity.companyId) ?? []);
    return [{ itemId: item.id, service: item.variantNameSnapshot, problem, tryAgain, sectionId, inBin, mayTake: !tryAgain && mayTakeScope(row.status, isLost), offer: offer && { version: offer.version, age: scopeAgeText(offer), html: agreementServiceHtml(offer, item, companies) } }];
  });
}
