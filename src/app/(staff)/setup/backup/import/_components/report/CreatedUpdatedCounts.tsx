import { shownCode } from "@/lib/labels/shown-code";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";

type Module = OakcloudImportReport["workspaces"][number]["modules"][number];

// Per table, how many rows were created and how many already existed and were overwritten with the backup's values, and how many were kept as they were.
// Shown after an import only; a preview does not look rows up.
export function CreatedUpdatedCounts({ module }: { module: Module }) {
  const rows = Object.entries(module.tables ?? {}).filter(([, counts]) => counts.created !== undefined || counts.updated !== undefined || counts.kept !== undefined);
  if (rows.length === 0) return <span className="s">Not counted</span>;
  return (
    <ul className="s">
      {rows.map(([table, counts]) => (
        <li key={table}>
          <b>{shownCode(table)}</b>: {counts.created ?? 0} new, {counts.updated ?? 0} overwritten
          {counts.kept ? ", " + counts.kept + " already there, left as they were" : ""}
        </li>
      ))}
    </ul>
  );
}
