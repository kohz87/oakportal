import type { ServiceFamilyDto } from "@/server/catalog/to-service-family-dto";

// The families whose name, code or description contains the text (ignoring case), or that hold a variant that does. A family is shown whole.
export function filterFamiliesBySearch(families: readonly ServiceFamilyDto[], text: string): ServiceFamilyDto[] {
  const needle = text.trim().toLowerCase();
  if (!needle) return [...families];
  const has = (value: string | null) => (value ?? "").toLowerCase().includes(needle);
  return families.filter(
    (family) =>
      has(family.name) || has(family.code) || has(family.description) || family.variants.some((variant) => has(variant.name) || has(variant.code)),
  );
}
