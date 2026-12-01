// A quick shape check for an email address typed in a form: one @, something before it, and a dot in the domain, with no spaces.
// The server checks again; this only lets a form say what is wrong next to the field.
export function looksLikeEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());
}
