import type { Ctx } from "@/lib/ctx/types";
import { contactDetailForCompany } from "@/lib/contacts/contact-detail-for-company";
import { getContact } from "@/server/contacts/get-contact";
import type { SignerSource } from "../_lib/signer-source-types";

// A contact picked for signing. Name, email and address are filled in from the contact record.
export async function contactSignerSource(ctx: Ctx, contactId: string, companyId: string | null = null): Promise<SignerSource> {
  const view = await getContact(ctx, { contactId });
  return {
    key: "contact-" + contactId,
    name: view.contact.fullName,
    role: "Signer",
    email: contactDetailForCompany(view, "EMAIL", companyId),
    address: view.contact.fullAddress ?? "",
    contactId,
    officerId: null,
  };
}
