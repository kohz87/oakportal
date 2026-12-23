// The words of a printed text for comparing: bullets are left out (the list draws them now) and a blank field reads the same in both.
// Capitals count: a name that printed in capitals and no longer does is a difference.
export function plainWords(text: string): string {
  return text.replace(/\{\{[^{}]*\}\}/g, " (blank) ").replace(/[•●▪◦‣·]/g, " ").replace(/\s+/g, " ").trim();
}
