import type { ContactDetails } from "@/server/generation/load-contact-details";
import { maskedId } from "@/lib/templates/masked-id";
import { idLabel } from "@/lib/templates/oak-doc/id-label";
import type { OakDocPerson } from "@/lib/templates/oak-doc/oak-doc-types";

// A shareholder as a person in a list. A company shows its UEN in full; anyone else shows the masked number (a generation run swaps in
// the full one by idKey).
export function shareholderPerson(
  holder: {
    id: string;
    contactId: string | null;
    name: string;
    shareholderType: string;
    identificationType: string | null;
    idNumberPrefix: string | null;
    idNumberLast4: string | null;
    nationality: string | null;
    address: string | null;
    allotmentDate: Date | null;
  },
  details: ContactDetails,
  company?: { corporateUen: string | null },
): OakDocPerson {
  const corporate = holder.shareholderType === "CORPORATE" || company !== undefined;
  const contact = details.get(holder.contactId ?? "");
  const uen = corporate ? (company?.corporateUen ?? null) : null;
  return {
    name: holder.name,
    ...(uen ? {} : { idKey: "shareholder:" + holder.id }),
    role: "Shareholder",
    rawRole: "SHAREHOLDER",
    email: contact?.email ?? "",
    phone: contact?.phone ?? "",
    address: holder.address ?? "",
    identificationNumber: uen ?? maskedId(holder.idNumberPrefix, holder.idNumberLast4) ?? "",
    idLabel: idLabel(uen ? "UEN" : holder.identificationType, corporate),
    isCorporate: corporate,
    nationality: holder.nationality ?? "",
    appointmentDate: holder.allotmentDate,
  };
}
