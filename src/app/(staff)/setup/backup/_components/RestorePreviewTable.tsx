"use client";

import { useState } from "react";
import { Button, DataTable, KeyValue, type DataColumn } from "@/components/ui";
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
  const [showAll, setShowAll] = useState(false);
  const changed = preview.models.filter((row) => row.change !== 0);
  const rows = showAll ? preview.models : changed;
  const pairs: [string, string][] = [
    ["Backup", preview.backupName],
    ["Taken", formatDate(preview.createdAt)],
    ["Stored files", preview.files.inBackup + " in backup, " + preview.files.current + " now (" + formatChange(preview.files.inBackup - preview.files.current) + ")"],
    ["Word template files", preview.templateFiles.inBackup + " in backup" + (preview.templateFiles.leftOut > 0 ? ", " + preview.templateFiles.leftOut + " could not be included when it was made" : "")],
    ["Schema migration", preview.schemaMigration.message],
    ...(preview.cleared.length > 0
      ? ([["Cleared (not in this backup)", preview.cleared.map((row) => humanModelName(row.model) + " (" + String(row.current) + ")").join(", ")]] as [string, string][])
      : []),
    ["Record types that change in count", String(changed.length) + " of " + String(preview.models.length)],
  ];
  return (
    <div className="stack form-gap">
      <KeyValue pairs={pairs} />
      <div className="restore-scroll">
        <DataTable columns={COLUMNS} rows={rows} rowKey={(row) => row.model} emptyText="No record type changes in count" />
      </div>
      {changed.length < preview.models.length ? (
        <div className="acts">
          <Button onClick={() => setShowAll((value) => !value)}>
            {showAll ? "Show only the types that change" : "Show all " + String(preview.models.length) + " record types"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
