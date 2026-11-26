// "Managing director" from "MANAGING_DIRECTOR".
export function formatOfficerRole(role: string): string {
  const words = role.toLowerCase().split("_").filter((word) => word.length > 0);
  return words.map((word, index) => (index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word)).join(" ");
}
