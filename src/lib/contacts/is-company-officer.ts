import { shortCompanyName } from "@/lib/labels/short-company-name";

// Company endings the list label keeps but that no person's name ends in.
const OTHER_ENDINGS = /[\s,]+(plc|lp|gmbh|incorporated)\.?$/i;

// Whether an officer record is a company, not a person: a UEN is marked, or the name ends in a company suffix (many officer records carry no ID type).
export function isCompanyOfficer(officer: { name: string; identificationType?: string | null }): boolean {
  if (officer.identificationType === "UEN") return true;
  const name = officer.name.trim();
  return shortCompanyName(name) !== name || OTHER_ENDINGS.test(name);
}
