import type { PickableDetail } from "./main-contact-detail";
import { orderForCompany } from "./order-for-company";

// The email or phone to use at a company: the company's own, else the Main one, else another general one, else one tied to another company
// (see orderForCompany). The primary one comes first within each, then the order given. "" when there is none.
export function contactDetailForCompany(contact: { details: readonly PickableDetail[] }, type: "EMAIL" | "PHONE", companyId: string | null): string {
  const ofType = contact.details.filter((detail) => detail.detailType === type).sort((a, b) => Number(b.isPrimary ?? false) - Number(a.isPrimary ?? false));
  return orderForCompany(ofType, companyId)[0]?.value ?? "";
}
