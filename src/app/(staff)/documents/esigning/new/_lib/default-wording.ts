import type { WizardState } from "./wizard-types";
import { stripExtension } from "./strip-extension";

// The subject and message the email step starts with. The message has no greeting: each signer's mail opens with one
// "Hello <name as entered>," line added when it is built, so a signer is greeted once.
export function defaultWording(state: Pick<WizardState, "documents" | "companyName">): { subject: string; message: string } {
  const first = state.documents[0] ? stripExtension(state.documents[0].name) : "documents";
  const others = state.documents.length > 1 ? " and " + (state.documents.length - 1) + " more" : "";
  const subject = "Please sign: " + first + others + (state.companyName ? " - " + state.companyName : "");
  const message = "Please review and sign. It takes a few minutes and no account is needed.";
  return { subject, message };
}
