import { formatBytes } from "@/lib/backup/format-bytes";
import type { OakcloudImportRow } from "./import-record-types";
import { importGate } from "./import-gate";
import { previewGateReason } from "./preview-gate-reason";
import { readBackupWorkspaceIds } from "../template-files/read-backup-workspace-ids";
import { TEMPLATE_FILES_RUNNING_MAX_MS, TEMPLATE_FILES_RUNNING_NOTE, TEMPLATE_FILES_WORKSPACES_PREFIX } from "../template-files/template-files-note";

// The serialisable view the import page renders. No password, path or key is part of it.
export type OakcloudImportView = {
  id: string;
  status: OakcloudImportRow["status"];
  fileName: string;
  sizeText: string;
  sha256Short: string;
  hasFile: boolean;
  errorCode: string | null;
  notes: string[];
  // The backup's workspace ids when a template files restore found nothing for the acting workspace (ids only; the page names those the viewer can open).
  backupWorkspaceIds: string[];
  // A template files restore is running (its running line is on the row and is recent).
  restoring: boolean;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  progress: unknown;
  dryRunReport: unknown;
  finalReport: unknown;
  previewBlockedReason: string | null;
  importBlockedReason: string | null;
};

export function toImportView(row: OakcloudImportRow): OakcloudImportView {
  const gate = importGate(row);
  return {
    id: row.id,
    status: row.status,
    fileName: row.fileName,
    sizeText: formatBytes(row.sizeBytes),
    sha256Short: row.sha256.slice(0, 12),
    hasFile: row.storedPath !== null,
    errorCode: row.errorCode,
    notes: (row.runNotes ?? []).filter((line) => line !== TEMPLATE_FILES_RUNNING_NOTE && !line.startsWith(TEMPLATE_FILES_WORKSPACES_PREFIX)),
    backupWorkspaceIds: readBackupWorkspaceIds(row.runNotes ?? []),
    restoring: (row.runNotes ?? []).includes(TEMPLATE_FILES_RUNNING_NOTE) && Date.now() - row.updatedAt.getTime() < TEMPLATE_FILES_RUNNING_MAX_MS,
    startedAt: row.startedAt ? row.startedAt.toISOString() : null,
    finishedAt: row.finishedAt ? row.finishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    progress: row.progressJson,
    dryRunReport: row.dryRunReport,
    finalReport: row.finalReport,
    previewBlockedReason: previewGateReason(row),
    importBlockedReason: gate.ok ? null : gate.reason,
  };
}
