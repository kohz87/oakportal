import { DataTable, type DataColumn } from "@/components/ui";
import { CreatedUpdatedCounts } from "./CreatedUpdatedCounts";
import { SkipReasons } from "./SkipReasons";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";

type Module = OakcloudImportReport["workspaces"][number]["modules"][number];

const COLUMNS: readonly DataColumn<Module>[] = [
  { key: "module", label: "Module", render: (row) => <b>{row.module}</b> },
  { key: "read", label: "Read", numeric: true },
  { key: "written", label: "Written", numeric: true },
  { key: "skipped", label: "Skipped", numeric: true },
  {
    key: "tables",
    label: "New / overwritten / kept, and why skipped",
    render: (row) => (
      <>
        <CreatedUpdatedCounts module={row} />
        <SkipReasons module={row} />
      </>
    ),
  },
  {
    key: "warnings",
    label: "Warnings",
    render: (row) => <span className="s">{row.warnings.length > 0 ? row.warnings.join("; ") : "None"}</span>,
  },
];

// The counts for one workspace, module by module.
export function WorkspaceModulesTable({ modules }: { modules: readonly Module[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={modules}
      rowKey={(row) => row.module}
      emptyText="No modules were reported"
    />
  );
}
