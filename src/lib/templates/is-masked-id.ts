// Whether a text is a masked ID number as maskedId writes it: a prefix, four dots, then at most the last four characters.
export function isMaskedId(value: string): boolean {
  return /^[^•]*••••[^•]{1,4}$/u.test(value);
}
