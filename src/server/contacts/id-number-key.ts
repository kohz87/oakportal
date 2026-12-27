/** The columns of a stored ID number that say who somebody is, without reading the number itself. */
export type StoredNumber = { idNumberHash: string | null; idNumberLast4: string | null };

// What a stored ID number is compared by to say who is one person: its stored hash, which is of the number without spaces, dashes and capitals. Nothing is decrypted. Null where the last four characters, stored in the clear, do not show a
// number: none stored (a number of 8 characters or fewer), a sign that is no letter or digit (a mask, a full stop at the end), fewer than two digits, or one digit over and over. Then only a person can say who it is ("Same person?").
// Server only: the hash never leaves it.
export function idNumberKey(stored: StoredNumber | null | undefined): string | null {
  const last4 = stored?.idNumberLast4 ?? "";
  const digits = last4.match(/\p{Nd}/gu) ?? [];
  const showsNumber = /^[\p{L}\p{N}]{4}$/u.test(last4) && digits.length >= 2 && new Set(digits).size > 1;
  return showsNumber ? stored!.idNumberHash : null;
}
