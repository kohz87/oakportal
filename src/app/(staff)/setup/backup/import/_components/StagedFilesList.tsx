import { DataTable, type DataColumn } from "@/components/ui";
import { formatBytes } from "@/lib/backup/format-bytes";
import type { StagedOakbackup } from "@/server/migration-import/staged/list-staged-oakbackups";
import { PickStagedFileButton } from "./PickStagedFileButton";

type StagedRow = { name: string; sizeText: string };

const COLUMNS: readonly DataColumn<StagedRow>[] = [
  { key: "name", label: "File" },
  { key: "sizeText", label: "Size", numeric: true, width: "nowrap" },
];

// The .oakbackup files already in the imports folder. Copy a very large file in by hand, then pick it here.
export function StagedFilesList({ files }: { files: readonly StagedOakbackup[] }) {
  const rows: StagedRow[] = files.map((file) => ({ name: file.name, sizeText: formatBytes(file.sizeBytes) }));
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.name}
      rowActions={(row) => <PickStagedFileButton name={row.name} />}
      emptyText="No backup files in the imports folder"
      emptyHint="Copy a .oakbackup file into the imports folder under STORAGE_PATH, then reload this page."
    />
  );
}
