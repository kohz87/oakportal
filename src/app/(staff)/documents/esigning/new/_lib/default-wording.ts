import type { WizardState } from "./wizard-types";
import { stripExtension } from "./strip-extension";

// The subject and message the email step starts with, built from the signers' first names and the documents.
export function defaultWording(state: Pick<WizardState, "documents" | "signers" | "companyName">): { subject: string; message: string } {
  const first = state.documents[0] ? stripExtension(state.documents[0].name) : "documents";
  const subject = "Please sign: " + first + (state.companyName ? " - " + state.companyName : "");
  const names = state.signers.map((signer) => signer.name.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/, "").split(" ")[0]);
  const greeting = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : (names[0] ?? "all");
  const message =
    "Dear " + greeting + ",\n\nPlease review and sign. It takes a few minutes and no account is needed.\n\nThank you,\nOaktree Solutions";
  return { subject, message };
}
