import type { Ctx } from "@/lib/ctx/types";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import { getCompany } from "@/server/companies/get-company";
import { appLink } from "../app-link";

// Company summary: name, owner and counts only (no ID numbers, no contact details).
export async function buildCompanyPayload(ctx: Ctx, companyId: string): Promise<TriggerPayload> {
  const view = await getCompany(ctx, { companyId });
  const name = view.company.name;
  return {
    ref: name,
    title: "Company summary",
    recordId: companyId,
    link: appLink("/companies/" + companyId),
    details: [
      "Officers on record: " + String(view.officers.length),
      "Shareholders on record: " + String(view.shareholders.length),
      "Charges on record: " + String(view.charges.length),
      "Linked contacts: " + String(view.contactCount),
    ],
  };
}
