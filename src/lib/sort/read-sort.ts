import { firstParam } from "@/lib/url/first-param";
import type { SortState } from "./sort-types";

type SearchParams = Record<string, string | string[] | undefined>;

// The list's order from ?sort=key&dir=asc|desc. Only keys in allowed count; anything else gives the fallback (the list's own default order, or none).
export function readSort(params: SearchParams, allowed: readonly string[], fallback?: SortState): SortState | undefined {
  const key = firstParam(params.sort);
  if (key && allowed.includes(key)) return { key, dir: firstParam(params.dir) === "desc" ? "desc" : "asc" };
  return fallback;
}
