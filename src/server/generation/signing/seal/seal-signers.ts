import type { DocumentSeal } from "@/lib/seal/document-seal";
import type { PlannedSigner } from "../plan-signers";
import { sealPart } from "./seal-part";

// Who signs, in their order. Their emails are not part of it: the page of the documents shows none, and e-signing shows each before anything is sent.
export function sealSigners(signers: readonly Pick<PlannedSigner, "key" | "name" | "role">[]): DocumentSeal {
  return Object.assign(sealPart("order", "who signs", signers.map(({ key }) => key)), ...signers.map(({ key, name, role }) => sealPart("signer " + key, "the details of " + name, [name, role]))) as DocumentSeal;
}
