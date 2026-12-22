// The hidden form field the page adds, once it has loaded, to a company name question that must be checked: it holds the name the
// person has seen checked. The page's own "check every question" reads it; the server never trusts it.
export function nameCheckSeenInputName(fieldKey: string): string {
  return "name-check-seen:" + fieldKey;
}
