export interface DescribeEmptyInput {
  /** What the list holds, plural: "companies". */
  noun: string;
  /** The search text in the box, if any. */
  search?: string;
  /** One plain-words label per active filter: "Stage: Active". */
  filters?: readonly string[];
  /** What to say when nothing is searched or filtered: the list really is empty. */
  firstRun: { title: string; hint: string };
}

export interface EmptyDescription {
  title: string;
  hint: string;
  /** True when a search or filter caused the empty list, so a Clear button belongs under it. */
  filtered: boolean;
  /** The Clear button's words, matching what is active. */
  clearLabel: string;
}

// The words for an empty list. With a search or filter on, it names them ("No companies match “pte” and Stage: Active")
// and points to Clear; the first-use text is only for a list nobody has searched or filtered.
export function describeEmpty({ noun, search, filters = [], firstRun }: DescribeEmptyInput): EmptyDescription {
  const text = (search ?? "").trim();
  const parts = [...(text ? ["“" + text + "”"] : []), ...filters];
  if (parts.length === 0) return { ...firstRun, filtered: false, clearLabel: "" };
  const named = parts.length === 1 ? parts[0]! : parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1];
  const clearLabel = text && filters.length > 0 ? "Clear search and filters" : text ? "Clear search" : filters.length > 1 ? "Clear filters" : "Clear filter";
  return { title: "No " + noun + " match " + named, hint: (parts.length > 1 ? "Clear them" : "Clear it") + " to see the full list again.", filtered: true, clearLabel };
}
