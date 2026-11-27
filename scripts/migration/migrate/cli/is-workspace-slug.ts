// Oakportal workspace slugs: lower case letters, digits and dashes, 2 to 63 characters, starting with a letter or digit.
export function isWorkspaceSlug(value: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,62}$/.test(value);
}
