import { buildCountryList } from "./build-country-list";
import { buildCurrencyList } from "./build-currency-list";
import { NATIONALITIES } from "./built-in-nationalities";

export interface BuiltInOptionList {
  builtInKey: "countries" | "nationalities" | "currencies" | "ssic";
  name: string;
  normalizedKey: string;
  allowCsvReplace: boolean;
  entries(): { value: string; label: string }[];
}

// The four protected lists. Names and keys are Oakcloud's, so an imported list with the same key is recognised. SSIC codes come from
// the workspace's SSIC table, so its own entries are empty and it cannot be replaced by CSV.
export const BUILT_IN_OPTION_LISTS: readonly BuiltInOptionList[] = [
  { builtInKey: "countries", name: "Countries", normalizedKey: "countries", allowCsvReplace: true, entries: buildCountryList },
  {
    builtInKey: "nationalities",
    name: "Nationalities",
    normalizedKey: "nationalities",
    allowCsvReplace: true,
    entries: () => NATIONALITIES.map((name) => ({ value: name, label: name })),
  },
  { builtInKey: "currencies", name: "ISO currencies", normalizedKey: "currencies", allowCsvReplace: true, entries: buildCurrencyList },
  { builtInKey: "ssic", name: "SSIC 2025", normalizedKey: "ssic 2025", allowCsvReplace: false, entries: () => [] },
];
