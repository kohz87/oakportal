// Words in a label or key that mark a value as an ID number. "Identification Number", "ID No.", "IC No" and "UIN" count;
// "id" and "identification" alone do not.
export const ID_WORDS = /\b(nric|fin|passport|uin|(?:id|ic|identity|identification)\s*(?:number|no|num))\b/i;

// Whole row keys that name an ID number when written as one word ("NRICNo", "passportno"), compared lowercased with separators removed. For
// list rows only. Whole keys on purpose: a prefix or suffix rule would also drop "financialYearEnd" or "topicNo".
export const ID_ROW_KEYS: readonly string[] = [
  "nric",
  "nricno",
  "nricfin",
  "fin",
  "finno",
  "passport",
  "passportno",
  "passportnumber",
  "uin",
  "idno",
  "idnumber",
  "icno",
  "icnumber",
];
