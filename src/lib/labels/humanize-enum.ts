// Words that stay upper case when an enum value is shown as text.
const ACRONYMS = new Set(["NRIC", "FIN", "UEN", "CEO", "CFO", "GST", "IPC", "FYE", "AGM", "SSIC", "ACRA", "MCP", "POC", "CPF", "IR8A", "IR8S", "ECI", "KYC", "AML", "PDF", "CSV", "SMS", "API", "ID", "SG"]);

// Words spelled another way on screen than in the stored value.
const SPELLINGS = new Map([["FINALIZED", "finalised"]]);

// Turns an enum value such as PRIVATE_LIMITED into "Private limited". A blank value reads "Not set".
export function humanizeEnum(value: string | null | undefined): string {
  if (!value) return "Not set";
  const words = value
    .split("_")
    .filter((word) => word.length > 0)
    .map((word) => (ACRONYMS.has(word.toUpperCase()) ? word.toUpperCase() : (SPELLINGS.get(word.toUpperCase()) ?? word.toLowerCase())));
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
