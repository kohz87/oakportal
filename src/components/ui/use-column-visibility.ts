"use client";

import { useCallback, useEffect, useState } from "react";
import { defaultColumnKeys } from "./default-column-keys";
import { readStoredColumns } from "./read-stored-columns";
import { resolveVisibleColumns, type ColumnOption } from "./resolve-visible-columns";
import { writeStoredColumns } from "./write-stored-columns";

// Visible column keys for one table, saved in localStorage under the table id. The first render uses the
// defaults (every column not marked defaultHidden when defaultKeys is omitted) so server and client markup match; the saved choice is
// read after mount.
export function useColumnVisibility(
  tableId: string,
  columns: readonly ColumnOption[],
  defaultKeys?: readonly string[],
): [string[], (next: string[]) => void] {
  const [value, setValue] = useState<string[]>(() =>
    resolveVisibleColumns(columns, defaultKeys ?? defaultColumnKeys(columns)),
  );

  useEffect(() => {
    const stored = readStoredColumns(tableId);
    if (stored) setValue(resolveVisibleColumns(columns, stored));
    // Only the table id matters here: columns is often a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableId]);

  const update = useCallback(
    (next: string[]) => {
      const resolved = resolveVisibleColumns(columns, next);
      setValue(resolved);
      writeStoredColumns(tableId, resolved);
    },
    [columns, tableId],
  );

  return [value, update];
}
