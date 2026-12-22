import { ID_NUMBER_MESSAGE, type IdNumberReason } from "./id-number-messages";

// The reason code of an ID number's refusal message, or null for any other message. The draft keeps this code, never the number.
export function idReasonOfError(error: string | undefined): IdNumberReason | null {
  const found = Object.entries(ID_NUMBER_MESSAGE).find(([, message]) => message === error);
  return found ? (found[0] as IdNumberReason) : null;
}
