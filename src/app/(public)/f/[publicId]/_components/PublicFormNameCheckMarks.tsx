import type { Ref } from "react";
import { nameCheckProofInputName } from "@/server/forms/name-check/name-check-proof-input-name";
import { nameCheckSeenInputName } from "@/server/forms/name-check/name-check-seen-input-name";

export interface PublicFormNameCheckMarksProps {
  fieldKey: string;
  /** The name the person has seen checked (normalised), or empty. */
  seen: string;
  /** The server's proof of that check, or empty. */
  proof: string;
  ref?: Ref<HTMLInputElement>;
}

// What a company name question posts about its check: which name the person has seen checked, and the server's proof of it.
export function PublicFormNameCheckMarks({ fieldKey, seen, proof, ref }: PublicFormNameCheckMarksProps) {
  return (
    <>
      <input type="hidden" ref={ref} name={nameCheckSeenInputName(fieldKey)} value={seen} />
      <input type="hidden" name={nameCheckProofInputName(fieldKey)} value={proof} />
    </>
  );
}
