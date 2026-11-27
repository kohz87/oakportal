import type { ColumnOption } from "@/components/ui/resolve-visible-columns";

export const AUDIT_TABLE_ID = "setup-audit";

export const AUDIT_COLUMN_OPTIONS: ColumnOption[] = [
  { key: "time", label: "Time", required: true },
  { key: "action", label: "Action" },
  { key: "summary", label: "Description" },
  { key: "actor", label: "User" },
  { key: "source", label: "Source" },
];
