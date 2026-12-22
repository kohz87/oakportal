import type { Ctx } from "@/lib/ctx/types";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import type { TemplateData } from "@/lib/templates/template-data-types";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";

// documentYearEnd: the financial year the document is about, when it says (see documentYearEnd in templates/fields).
// The data one company's document is filled with: the same snapshot and builder the template preview uses.
export async function loadTemplateData(ctx: Ctx, companyId: string, documentYearEnd?: string | null): Promise<TemplateData> {
  const snapshot = await loadCompanySnapshot(ctx, companyId);
  return buildSnapshotData({ ...snapshot, today: new Date(), documentYearEnd });
}
