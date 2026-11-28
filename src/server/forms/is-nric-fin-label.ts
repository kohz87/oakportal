// True when a field's label or key names an NRIC, FIN, UIN, IC (I/C, I.C.) or identity card, even if it also offers a passport:
// the check letter is only applied to an answer with the exact NRIC shape, which real passports essentially never have.
// Passport-only labels and a generic "ID number" are not enforced.
export function isNricFinLabel(label: string | null | undefined, key?: string | null): boolean {
  const text = ((label ?? "") + " " + (key ?? "")).replace(/[_-]+/g, " ");
  return /\b(nric|fin|uin|ic)\b|\bi[/.]\s?c\b|identity\s*card/i.test(text);
}
