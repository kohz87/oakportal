import type { SentrowebCategory, SentrowebMatch } from "@/lib/screening/sentroweb-match";
import { isRecord } from "./is-record";
import { plainTextOf } from "./plain-text-of";

const MOST_ALIASES = 5;

// One hit of the answer with only the fields that are kept: addresses, phone numbers, pictures and articles are left out.
export function toSentrowebMatch(category: SentrowebCategory, entry: unknown): SentrowebMatch {
  const hit = isRecord(entry) ? entry : {};
  const joined = (...parts: unknown[]) => parts.map(plainTextOf).filter(Boolean).join(" ") || null;
  const aliases = (Array.isArray(hit.aliases) ? hit.aliases : []).filter(isRecord);
  return {
    category,
    name: plainTextOf(hit.businessName) ?? joined(hit.forename, hit.middlename, hit.surname) ?? plainTextOf(hit.name) ?? plainTextOf(hit.countryName) ?? plainTextOf(hit.country) ?? "Unnamed match",
    country: plainTextOf(hit.nationality) ?? plainTextOf(hit.country) ?? plainTextOf(hit.countryName),
    dateOfBirth: plainTextOf(hit.dateOfBirth),
    yearOfBirth: plainTextOf(hit.yearOfBirth),
    source: plainTextOf(hit.source),
    matchType: plainTextOf(hit.category),
    uniqueId: plainTextOf(hit.uniqueID),
    aliases: aliases.flatMap((one) => plainTextOf(one.businessName) ?? joined(one.forename, one.middleName ?? one.middlename, one.surname) ?? []).slice(0, MOST_ALIASES),
  };
}
