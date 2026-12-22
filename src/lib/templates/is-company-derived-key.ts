// True for placeholder keys the system fills (the catalogue groups and the repeat items), so a batch never asks for them.
const DERIVED_HEADS = new Set(["company", "contact", "firm", "officer", "shareholder", "directors", "shareholders", "today"]);

export function isCompanyDerivedKey(key: string): boolean {
  return DERIVED_HEADS.has(key.split(".")[0] ?? key);
}
