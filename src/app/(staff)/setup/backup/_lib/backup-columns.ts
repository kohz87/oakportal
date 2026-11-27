import type { ColumnOption } from "@/components/ui/resolve-visible-columns";

export const BACKUP_TABLE_ID = "setup-backups";

export const BACKUP_COLUMN_OPTIONS: ColumnOption[] = [
  { key: "name", label: "Backup", required: true },
  { key: "statusLabel", label: "Status" },
  { key: "sizeText", label: "Size" },
  { key: "records", label: "Records" },
  { key: "files", label: "Files" },
  { key: "created", label: "Created" },
  { key: "sharepoint", label: "SharePoint" },
  { key: "actions", label: "", required: true },
];

// Records and Files start hidden, as in the mockup.
export const BACKUP_DEFAULT_COLUMNS = ["name", "statusLabel", "sizeText", "created", "sharepoint"];
