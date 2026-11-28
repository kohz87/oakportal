// Plain English relationship label with a capital first letter: "SHARE_HOLDER" becomes "Share holder"; empty becomes "Contact".
export function relationshipLabel(raw: string): string {
  const text = raw.replace(/[_-]+/g, " ").trim().toLowerCase();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "Contact";
}
