// The key two lists are compared by: spaces and underscores count as one space, capitals do not matter (Oakcloud's rule).
export function normalizePresetKey(name: string): string {
  return name.trim().replace(/[_\s]+/g, " ").toLocaleLowerCase("en");
}
