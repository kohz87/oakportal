import type { Ctx } from "@/lib/ctx/types";
import { getContact } from "@/server/contacts/get-contact";
import type { SignerSource } from "../_lib/signer-source-types";
import { primaryEmail } from "./primary-email";

// A contact picked for signing. Name, email and address are filled in from the contact record.
export async function contactSignerSource(ctx: Ctx, contactId: string): Promise<SignerSource> {
  const view = await getContact(ctx, { contactId });
  return {
    key: "contact-" + contactId,
    name: view.contact.fullName,
    role: "Signer",
    email: primaryEmail(view.details),
    address: view.contact.fullAddress ?? "",
    contactId,
    officerId: null,
  };
}
