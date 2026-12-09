// Oakcloud's company-folder-search: the search term drops a legal ending ("Pte. Ltd.", "Limited" ...) so a folder named without it still matches.
const LEGAL_SUFFIX = /\s*,?\s*(?:pte\.?\s+ltd\.?|private\s+limited|public\s+limited|incorporated|corporation|limited|llp|llc|inc|corp|company|co|pte|private|ltd)\.?\s*$/i;

export function companyFolderSearchTerm(companyName: string): string {
  const original = companyName.trim().replace(/\s+/g, " ");
  let result = original;
  while (result) {
    const stripped = result.replace(LEGAL_SUFFIX, "").trim();
    if (stripped === result) break;
    result = stripped;
  }
  return result || original;
}
