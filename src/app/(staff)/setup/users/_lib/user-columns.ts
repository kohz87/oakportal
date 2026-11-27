import type { ColumnOption } from "@/components/ui/resolve-visible-columns";

export const USER_TABLE_ID = "setup-users";

// The Users table's columns; the person always stays on.
export const USER_COLUMN_OPTIONS: ColumnOption[] = [
  { key: "name", label: "User", required: true },
  { key: "roleName", label: "Role" },
  { key: "companiesLabel", label: "Companies" },
  { key: "statusLabel", label: "Status" },
  { key: "lastLabel", label: "Last login" },
];
