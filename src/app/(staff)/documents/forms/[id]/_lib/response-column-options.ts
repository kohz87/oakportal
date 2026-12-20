import type { ColumnOption } from "@/components/ui/resolve-visible-columns";
import { orderColumnKeys } from "@/server/forms/responses/order-column-keys";

// The fixed columns of the responses table. Their keys are the ones the table settings may name, with Oakcloud's two old names mapped.
const FIXED_COLUMNS: { key: string; label: string }[] = [
  { key: "respondent", label: "Respondent" },
  { key: "company", label: "Company" },
  { key: "submittedText", label: "Submitted" },
  { key: "status", label: "Status" },
  { key: "tags", label: "Tags" },
  { key: "attachments", label: "Attachments" },
  { key: "flagged", label: "AI review" },
];

// The column chooser's options: the fixed columns, then one per answer column (keyed a:<question key>). Fixed columns are on by default; an
// answer column is on only when the form's table settings name it. Order follows the table settings; ids that no longer exist are ignored.
export function responseColumnOptions(
  columns: readonly { key: string; label: string; onByDefault: boolean }[],
  columnOrder: readonly string[],
): { options: ColumnOption[]; defaultKeys: string[] } {
  const options: ColumnOption[] = [
    ...FIXED_COLUMNS.map((column) => ({ key: column.key, label: column.label })),
    ...columns.map((column) => ({ key: "a:" + column.key, label: column.label, defaultHidden: !column.onByDefault })),
  ];
  const mapped = columnOrder.map((id) => (id === "__submitted" ? "submittedText" : id === "__status" ? "status" : "a:" + id));
  const ordered = orderColumnKeys(
    options.map((option) => option.key),
    mapped,
  );
  const byKey = new Map(options.map((option) => [option.key, option]));
  const sorted = ordered.map((key) => byKey.get(key)).filter((option): option is ColumnOption => option !== undefined);
  const defaultKeys = sorted.filter((option) => !option.defaultHidden).map((option) => option.key);
  return { options: sorted, defaultKeys };
}
