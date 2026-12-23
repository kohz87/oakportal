import type { CompanySeal } from "@/lib/seal/document-seal";
import type { BatchDocument } from "../load-batch-company";
import type { PlannedSigner } from "../plan-signers";
import { sealDraft } from "./seal-draft";
import { sealSigners } from "./seal-signers";

// The seal of what is about to go out for one company, made anew from the documents as they are stored and who signs them, as this person may see them.
export function sealCompany(documents: readonly BatchDocument[], signers: readonly PlannedSigner[], mayReadContacts: boolean): CompanySeal {
  return { documents: Object.fromEntries(documents.map((one) => [one.id, sealDraft(one, mayReadContacts)])), signers: sealSigners(signers) };
}
