// The response table settings (Oakcloud parseFormResponseTableSettings): the summary fields and the column order are lists
// of trimmed, non-blank, unique keys; the column widths come from readColumnWidths. Oakcloud sets no limit on the lists.
import type { ResponseTableSettings } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readStringList } from "@/lib/forms/read-json/read-string-list";
import { readColumnWidths } from "@/lib/forms/settings/read-column-widths";

const NO_LIMIT = Number.POSITIVE_INFINITY;

export function readResponseTableSettings(s: unknown): ResponseTableSettings {
  const table = asJsonRecord(asJsonRecord(s).responseTable);
  const keyList = { maxItems: NO_LIMIT, maxLength: NO_LIMIT, dedupe: true };
  return {
    summaryFieldKeys: readStringList(table.summaryFieldKeys, keyList),
    columnOrder: readStringList(table.columnOrder, keyList),
    columnWidths: readColumnWidths(table.columnWidths),
  };
}
