import type { ColumnOption } from "@/components/ui/resolve-visible-columns";

// The columns the rules table can show. Code and name always stay on.
export const RULE_COLUMN_OPTIONS: ColumnOption[] = [
  { key: "code", label: "Code", required: true },
  { key: "name", label: "Rule", required: true },
  { key: "authority", label: "Authority" },
  { key: "currentVersion", label: "Current version" },
  { key: "hasDraft", label: "Draft" },
];
