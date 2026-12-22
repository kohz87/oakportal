// Whether rows are missing from what a category chip shows. Generated documents are all in "Generated" (see toGeneratedRows), every
// other category holds vault files, and each kind is read with its own limit.
export function isCategoryCut(category: string, vaultCut: boolean, generatedCut: boolean): boolean {
  if (category === "all") return vaultCut || generatedCut;
  return category === "Generated" ? generatedCut : vaultCut;
}
