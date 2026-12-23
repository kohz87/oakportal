import { joinNames } from "@/lib/labels/join-names";

// The first three of a list in words, and how many more there are.
export function fewNames(names: readonly string[]): string {
  return names.length > 3 ? names.slice(0, 3).join(", ") + " and " + (names.length - 3) + " more" : joinNames(names);
}
