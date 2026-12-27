/** The columns of a stored ID number that say who somebody is, without reading the number itself. */
export type StoredNumber = { idNumberHash: string | null; idNumberPrefix: string | null; idNumberLast4: string | null };

// What a stored ID number is compared by to say who is one person: its stored hash, which is of the number without spaces, dashes and capitals. Nothing is decrypted. Null where the first character and the last four, stored in the clear, do not
// show a number: none stored (a number of 8 characters or fewer), a sign that is no letter or digit (a mask at the front or the end, a full stop), fewer than two digits, or one digit over and over. Then only a person can say who it is
// ("Same person?"). A mask in the middle ("SXXXX567D") can't be seen here: a new one is not stored (idNumberFields), and one from before is asked about beside a number with the same last four (compareNumbers). Server only: the hash never
// leaves it.
export function idNumberKey(stored: StoredNumber | null | undefined): string | null {
  const last4 = stored?.idNumberLast4 ?? "";
  const digits = last4.match(/\p{Nd}/gu) ?? [];
  const isPlain = /^[\p{L}\p{N}]{4}$/u.test(last4) && /^[\p{L}\p{N}]?$/u.test(stored?.idNumberPrefix ?? "");
  return isPlain && digits.length >= 2 && new Set(digits).size > 1 ? stored!.idNumberHash : null;
}
