import { COUNTRY_REGION_CODES } from "./built-in-country-codes";

// The built-in countries list: each region code's English name, de-duplicated, sorted. Value and label are the name.
export function buildCountryList(): { value: string; label: string }[] {
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const seen = new Set<string>();
  const list: string[] = [];
  for (const code of COUNTRY_REGION_CODES) {
    const name = names.of(code) ?? code;
    if (seen.has(name)) continue;
    seen.add(name);
    list.push(name);
  }
  return list
    .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }))
    .map((name) => ({ value: name, label: name }));
}
