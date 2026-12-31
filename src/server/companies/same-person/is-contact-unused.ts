import type { Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";

const OWN_ACTIONS = ["CONTACT_CREATED", "CONTACT_LINKED"];

// Whether nothing holds a contact and nobody worked on it since it was made, so that it may go with nothing left but its history. A record that may point at a contact must be counted here to compile.
export async function isContactUnused(tx: ScopedTx, contactId: string): Promise<boolean> {
  const where = { contactId };
  const holds = {
    chargeHoldings: () => tx.companyCharge.count({ where: { chargeHolderId: contactId } }),
    companyRelations: () => tx.companyContact.count({ where }),
    officerPositions: () => tx.companyOfficer.count({ where }),
    esigningPinnedSigners: () => tx.esigningPinnedSigner.count({ where }),
    shareholdings: () => tx.companyShareholder.count({ where }),
    contactDetails: () => tx.contactDetail.count({ where }),
    formSubmissions: () => tx.formSubmission.count({ where }),
    noteTabs: () => tx.noteTab.count({ where }),
    duplicateDecisionsAsLeft: () => tx.contactDuplicateDecision.count({ where: { leftContactId: contactId } }),
    duplicateDecisionsAsRight: () => tx.contactDuplicateDecision.count({ where: { rightContactId: contactId } }),
    mergeOperations: () => tx.contactMergeOperation.count({ where: { masterContactId: contactId } }),
    documentContactLinks: () => tx.documentContactLink.count({ where }),
    documentRequestRecipients: () => tx.documentRequestRecipient.count({ where }),
    contactFormLinks: () => tx.contactFormLink.count({ where }),
    proposals: () => tx.proposal.count({ where }),
    esigningRecipients: () => tx.esigningEnvelopeRecipient.count({ where }),
    screenings: () => tx.contactScreening.count({ where }),
    screeningChecks: () => tx.screeningCheck.count({ where }),
    workedOn: () => tx.auditLog.count({ where: { resource: "contacts", resourceId: contactId, action: { notIn: OWN_ACTIONS } } }),
  } satisfies Record<keyof Prisma.ContactCountOutputType | "workedOn", () => Promise<number>>;
  for (const count of Object.values(holds)) if ((await count()) > 0) return false;
  return true;
}
