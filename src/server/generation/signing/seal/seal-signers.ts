import type { DocumentSeal } from "@/lib/seal/document-seal";
import type { PlannedSigner } from "../plan-signers";
import { sealPart } from "./seal-part";

// Who signs, in their order, with the email their record has. One typed on the page is not in here: it goes out exactly as it stands there.
export function sealSigners(signers: readonly Pick<PlannedSigner, "key" | "name" | "role" | "email">[]): DocumentSeal {
  return Object.assign(sealPart("order", "who signs", signers.map(({ key }) => key)), ...signers.map(({ key, name, role, email }) => sealPart("signer " + key, "the details of " + name, [name, role, email]))) as DocumentSeal;
}
