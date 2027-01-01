import { COUNTRIES } from "@/lib/contacts/countries";

// Only words that can mean one country.
const PEOPLE: Record<string, string> = {
  american: "United States",
  australian: "Australia",
  british: "United Kingdom",
  chinese: "China",
  filipino: "Philippines",
  french: "France",
  german: "Germany",
  indian: "India",
  indonesian: "Indonesia",
  japanese: "Japan",
  malaysian: "Malaysia",
  singaporean: "Singapore",
  thai: "Thailand",
  vietnamese: "Vietnam",
};

// The country a contact stores for a nationality somebody answered, "Singapore" or "Singaporean"; null when the list has none for it.
export function countryOfAnswer(answer: string): string | null {
  const words = answer.trim().toLowerCase();
  return COUNTRIES.find((country) => country.toLowerCase() === words) ?? PEOPLE[words] ?? null;
}
