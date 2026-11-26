import type { SelectOption } from "@/components/ui";

// Puts an empty choice first, so a field can be left unset.
export function withBlankOption(options: readonly SelectOption[], label: string): SelectOption[] {
  return [{ value: "", label }, ...options];
}
