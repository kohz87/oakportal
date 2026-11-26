// Company entity types, as the companies module stores them.
export const COMPANY_ENTITY_TYPES = [
  "PRIVATE_LIMITED",
  "EXEMPTED_PRIVATE_LIMITED",
  "PUBLIC_LIMITED",
  "PUBLIC_COMPANY_LIMITED_BY_GUARANTEE",
  "SOLE_PROPRIETORSHIP",
  "PARTNERSHIP",
  "LIMITED_PARTNERSHIP",
  "LIMITED_LIABILITY_PARTNERSHIP",
  "FOREIGN_COMPANY",
  "VARIABLE_CAPITAL_COMPANY",
  "OTHER",
] as const;

export type CompanyEntityType = (typeof COMPANY_ENTITY_TYPES)[number];

// ACRA text is stored as two fields: the entity type ("Local Company", "Foreign Company") and the company type
// description ("Private Company Limited By Shares", "Exempt Private Company Limited By Shares", ...).
// Maps both to the closest company entity type; the description decides when it is given. Anything unrecognised becomes OTHER.
export function mapAcraEntityType(entityType: string, companyTypeDescription = ""): CompanyEntityType {
  const text = (companyTypeDescription + " " + entityType).toUpperCase().replace(/[^A-Z]+/g, " ").trim();
  if (text.includes("LIMITED LIABILITY PARTNERSHIP")) return "LIMITED_LIABILITY_PARTNERSHIP";
  if (text.includes("LIMITED PARTNERSHIP")) return "LIMITED_PARTNERSHIP";
  if (text.includes("SOLE PROPRIETOR")) return "SOLE_PROPRIETORSHIP";
  if (text.includes("PARTNERSHIP")) return "PARTNERSHIP";
  if (text.includes("FOREIGN")) return "FOREIGN_COMPANY";
  if (text.includes("VARIABLE CAPITAL")) return "VARIABLE_CAPITAL_COMPANY";
  if (text.includes("EXEMPT") && text.includes("PRIVATE")) return "EXEMPTED_PRIVATE_LIMITED";
  if (text.includes("PUBLIC") && text.includes("GUARANTEE")) return "PUBLIC_COMPANY_LIMITED_BY_GUARANTEE";
  if (text.includes("PUBLIC")) return "PUBLIC_LIMITED";
  if (text.includes("PRIVATE") || text.includes("LOCAL COMPANY")) return "PRIVATE_LIMITED";
  return "OTHER";
}
