// A field of a repeating section's item (director.name, shareholder.numberOfShares): known only inside the section.
export function isItemFieldTag(tag: string): boolean {
  return /^(director|shareholder|officer|contact|agreementEntity|item)\./.test(tag);
}
