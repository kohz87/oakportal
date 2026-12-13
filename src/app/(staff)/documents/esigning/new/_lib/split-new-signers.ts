import { addSigner, type SignerInput } from "./add-signer";
import { whyNotSigner } from "./why-not-signer";
import type { WizardSigner } from "./wizard-types";

// Several people at once: who can be added, and a line for each one left out because the list (or an earlier one of them)
// already has that person. The same contact twice (two posts) is one person and gets no line.
export function splitNewSigners<T extends SignerInput>(signers: readonly WizardSigner[], people: readonly T[]): { fresh: T[]; skipped: string[] } {
  let list: readonly WizardSigner[] = signers;
  const fresh: T[] = [];
  const skipped: string[] = [];
  for (const person of people) {
    const why = whyNotSigner(list, person);
    if (why === null) {
      fresh.push(person);
      list = addSigner(list, person);
    } else if (person.contactId === null || !list.some((signer) => signer.contactId === person.contactId)) {
      skipped.push(person.name + " was not added: " + why);
    }
  }
  return { fresh, skipped };
}
