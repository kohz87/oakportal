import type { Ctx } from "@/lib/ctx/types";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { getContact } from "@/server/contacts/get-contact";
import type { SignerSource } from "../_lib/signer-source-types";
import { primaryEmail } from "./primary-email";

// An officer on record. Email comes from the linked contact when there is one.
export async function officerSignerSource(
  ctx: Ctx,
  officer: { id: string; name: string; role: string; address: string | null; contactId: string | null },
): Promise<SignerSource> {
  const contact = officer.contactId ? await getContact(ctx, { contactId: officer.contactId }) : null;
  return {
    key: "officer-" + officer.id,
    name: officer.name,
    role: humanizeEnum(officer.role),
    email: contact ? primaryEmail(contact.details) : "",
    address: officer.address ?? contact?.contact.fullAddress ?? "",
    contactId: officer.contactId,
    officerId: officer.id,
  };
}
