import { shownCode } from "@/lib/labels/shown-code";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";

type Module = OakcloudImportReport["workspaces"][number]["modules"][number];

// Why rows were skipped, table by table, as a fold under the module's row. Reasons name fields and rules, never values.
export function SkipReasons({ module }: { module: Module }) {
  const skipped = Object.entries(module.tables ?? {}).filter(([, counts]) => counts.skipped > 0);
  if (skipped.length === 0) return <span className="s">None</span>;
  return (
    <details>
      <summary className="s">Why rows were skipped</summary>
      <ul className="s">
        {skipped.map(([table, counts]) => (
          <li key={table}>
            <b>{shownCode(table)}</b>: {counts.skipped} of {counts.read}
            <ul>
              {Object.entries(counts.reasons).map(([reason, n]) => (
                <li key={reason}>
                  {reason} ({n})
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </details>
  );
}
