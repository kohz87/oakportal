import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";

type Module = OakcloudImportReport["workspaces"][number]["modules"][number];

// Per table, how many rows were created and how many already existed and were overwritten with the backup's values.
// Shown after an import only; a preview does not look rows up.
export function CreatedUpdatedCounts({ module }: { module: Module }) {
  const rows = Object.entries(module.tables ?? {}).filter(([, counts]) => counts.created !== undefined || counts.updated !== undefined);
  if (rows.length === 0) return <span className="s">Not counted</span>;
  return (
    <ul className="s">
      {rows.map(([table, counts]) => (
        <li key={table}>
          <b>{table}</b>: {counts.created ?? 0} new, {counts.updated ?? 0} overwritten
        </li>
      ))}
    </ul>
  );
}
