import type { MadeEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { fewNames } from "./few-names";

// What is not as the page showed it, by document, and in who signs. A document it had not shown is said to be changed since it was made.
export function changedMessage({ changed, signersChanged }: Pick<MadeEnvelope, "changed" | "signersChanged">): string {
  const parts = [...changed.map(({ title, what, unseen }) => title + (unseen ? " was changed after it was made (" : " is not as you saw it (") + fewNames(what) + ")."), ...(signersChanged.length > 0 ? ["Who signs is not as you saw it (" + fewNames(signersChanged) + ")."] : [])];
  return parts.join(" ") + " No envelope was made yet.";
}
