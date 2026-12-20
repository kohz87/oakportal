// A page break that starts a page. A repeat-group start or end is also a PAGE_BREAK row, but it is a marker, not a page. A block divider is a line between blocks, so it is not a page either.
import { readInputType } from "@/lib/forms/input-type";

export function isPageBoundary(field: { type: string; inputType?: string | null }): boolean {
  return field.type === "PAGE_BREAK" && !["repeat_start", "repeat_end", "block_divider"].includes(readInputType(field.inputType) ?? "");
}
