// The blanks of a company's documents together, from the number of each (null: not known, or a document that cannot be made). Null when none is known to be left
// and some are not known: only documents that were read and have no blank make a company complete.
export function companyBlanks(blanks: readonly (number | null)[]): number | null {
  const known = blanks.reduce<number>((sum, one) => sum + (one ?? 0), 0);
  return known === 0 && blanks.includes(null) ? null : known;
}
