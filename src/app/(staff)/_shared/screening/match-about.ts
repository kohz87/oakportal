import { dateText } from "@/lib/labels/date-text";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import type { SentrowebCategory, SentrowebMatch } from "@/lib/screening/sentroweb-match";

const KINDS: Record<SentrowebCategory, string> = {
  FATF: "Country on the FATF lists",
  PEP: "Politically exposed person",
  SIP: "Special interest person",
  SIE: "Special interest entity",
};

// A hit in one line: "Politically exposed person · Malaysia · born 1961". Only what Sentroweb gave.
export function matchAbout({ category, country, dateOfBirth, yearOfBirth, source }: Pick<SentrowebMatch, "category" | "country" | "dateOfBirth" | "yearOfBirth" | "source">): string {
  const born = dateOfBirth && isRealDayKey(dateOfBirth) ? dateText(dateOfBirth) : dateOfBirth || yearOfBirth;
  // "PEP" among the lists says no more than the kind does.
  const lists = source?.split(", ").filter((list) => list !== "PEP").join(", ");
  return [KINDS[category] ?? "Listed", country, born ? "born " + born : null, lists].filter(Boolean).join(" · ");
}
