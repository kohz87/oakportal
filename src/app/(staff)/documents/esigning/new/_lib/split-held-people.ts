import { findSameSigner } from "./find-same-signer";
import type { SignerSource } from "./signer-source-types";

// "Add everyone" leaves out the people whose row holds a typed email that is not added yet, so it is not lost. Their other
// rows (a second office) are left out too: adding one would count as adding them. Each person gets one line.
export function splitHeldPeople(waiting: SignerSource[], typedKeys: readonly string[]): { ready: SignerSource[]; held: string[] } {
  const typed = waiting.filter((person) => typedKeys.includes(person.key));
  // Matched as the signer list matches, so no row left in can mark a held one as added.
  const asSigners = typed.map((person) => ({ ...person, id: person.key, group: "A" as const }));
  return {
    ready: waiting.filter((person) => !typedKeys.includes(person.key) && findSameSigner(asSigners, person) === null),
    held: [...new Set(typed.map((person) => person.name + " has an email typed: add them on their row."))],
  };
}
