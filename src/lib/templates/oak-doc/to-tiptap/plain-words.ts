// The words of a printed text for comparing: bullets are left out (the list draws them now), a blank field reads the same in both, and
// capitals are the same letters, since every field that loses its capitals is in the report by itself.
export function plainWords(text: string): string {
  return text.replace(/\{\{[^{}]*\}\}/g, " (blank) ").replace(/[•●▪◦‣·]/g, " ").replace(/\s+/g, " ").trim().toLocaleLowerCase("en-SG");
}
