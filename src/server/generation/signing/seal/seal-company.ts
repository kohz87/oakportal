import type { CompanySeal } from "@/lib/seal/document-seal";
import type { BatchDocument } from "../load-batch-company";
import type { PlannedSigner } from "../plan-signers";
import { sealDraft } from "./seal-draft";
import { sealSigners } from "./seal-signers";

// The seal of what is about to go into one company's envelope, made anew from the documents as they are stored and who their signature blocks name, as this person may see them. Somebody
// picked for a document without a block is not in it: the page has no word on who signs that.
export function sealCompany(documents: readonly BatchDocument[], signers: readonly PlannedSigner[], mayReadContacts: boolean): CompanySeal {
  return { documents: Object.fromEntries(documents.map((one) => [one.id, sealDraft(one, mayReadContacts)])), signers: sealSigners(signers.filter(({ inBlock }) => inBlock)) };
}
