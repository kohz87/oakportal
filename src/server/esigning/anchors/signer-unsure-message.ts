import type { UnsureSigner } from "./find-unsure-signers";

// What stops a draft whose signer stands on the block of somebody else of their name, and what to do about it.
export function signerUnsureMessage({ who, fileName, page }: Pick<UnsureSigner["block"], "who" | "fileName" | "page">): string {
  return "The signature block of “" + who + "” in " + fileName + ", page " + page + ", is for somebody else than the signer of that name: the company’s record has two people. Say who signs it under “Who signs here?” on Place fields.";
}
