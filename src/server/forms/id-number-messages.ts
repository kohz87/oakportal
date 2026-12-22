// The two reasons an ID number is refused, in the words the person reads. A draft keeps only the reason code of a refused number
// (never the number), so the page can say why when it opens again.
export type IdNumberReason = "check-letter" | "invalid";

export const ID_NUMBER_MESSAGE: Record<IdNumberReason, string> = {
  "check-letter": "This ID number does not look right. Check the digits and the check letter at the end.",
  invalid: "Enter a valid ID number.",
};
