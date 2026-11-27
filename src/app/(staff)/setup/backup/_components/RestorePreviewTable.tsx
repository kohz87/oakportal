import { DataTable, KeyValue, type DataColumn } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { RestorePreview, RestorePreviewModel } from "@/server/backups/restore-preview-types";
import { formatChange } from "../_lib/format-change";
import { humanModelName } from "../_lib/human-model-name";

const COLUMNS: readonly DataColumn<RestorePreviewModel>[] = [
  { key: "model", label: "Records", render: (row) => humanModelName(row.model) },
  { key: "inBackup", label: "In backup", numeric: true, width: "nowrap" },
  { key: "current", label: "Now", numeric: true, width: "nowrap" },
  { key: "change", label: "Would change", numeric: true, width: "nowrap", render: (row) => formatChange(row.change) },
];

// What a restore would change. Shows counts only; no record is read out.
export function RestorePreviewTable({ preview }: { preview: RestorePreview }) {
  const changed = preview.models.filter((row) => row.change !== 0);
  const pairs: [string, string][] = [
    ["Backup", preview.backupName],
    ["Taken", formatDate(preview.createdAt)],
    ["Stored files", preview.files.inBackup + " in backup, " + preview.files.current + " now (" + formatChange(preview.files.inBackup - preview.files.current) + ")"],
    ["Schema migration", preview.schemaMigration.backup === preview.schemaMigration.current ? "Same as now" : "Differs from now"],
    ["Models that change", String(changed.length) + " of " + String(preview.models.length)],
  ];
  return (
    <div className="stack form-gap">
      <KeyValue pairs={pairs} />
      <div className="restore-scroll">
        <DataTable columns={COLUMNS} rows={preview.models} rowKey={(row) => row.model} emptyText="Nothing to compare" />
      </div>
    </div>
  );
}
