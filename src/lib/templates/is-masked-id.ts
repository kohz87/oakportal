// Whether a text is a masked ID number as maskedId writes it: a prefix, four dots, then at most the last four characters (none for a short number).
export function isMaskedId(value: string): boolean {
  return /^[^•]*••••[^•]{0,4}$/u.test(value);
}
