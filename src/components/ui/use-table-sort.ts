"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { readSort } from "@/lib/sort/read-sort";
import { sortRows } from "@/lib/sort/sort-rows";
import type { DataTableSort } from "./DataTable";

/**
 * Sorting for a list table that holds all its rows in the browser (a client component): reads ?sort= and ?dir= from the address,
 * and returns the rows in that order (names without regard to capitals) with the sort for DataTable's sort prop. keys are the
 * columns that may sort; valueOf gives the value a row has under a key when that is not the field of the same name.
 */
export function useTableSort<T>(rows: readonly T[], keys: readonly string[], valueOf?: (row: T, key: string) => unknown): { rows: T[]; sort: DataTableSort } {
  const pathname = usePathname();
  const search = useSearchParams();
  const query = search.toString();
  const params = useMemo(() => Object.fromEntries(new URLSearchParams(query)), [query]);
  const current = readSort(params, keys);
  const sorted = useMemo(
    () => sortRows(rows, current, (row, key) => (valueOf ? valueOf(row, key) : (row as Record<string, unknown>)[key])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, current?.key, current?.dir],
  );
  return { rows: sorted, sort: { current, baseHref: query ? pathname + "?" + query : pathname, presorted: true } };
}
