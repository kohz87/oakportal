import { Card, DataTable, type DataColumn } from "@/components/ui";
import { breakableEmail } from "@/app/(staff)/_shared/breakable-email";
import type { CopyRow } from "../_lib/copy-rows";

const COLUMNS: readonly DataColumn<CopyRow>[] = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email", render: (row) => breakableEmail(row.email) },
];

// Both columns stay on one line and are never hidden.
const WIDTHS = { name: "10rem", email: "12rem" };

// The CC people in their own card, apart from the signers. Shown only when there are some. The subtitle says so when the
// completed documents are not sent to them, so the page does not promise a copy.
export function CopyRecipientsCard({ rows, copiesOff }: { rows: CopyRow[]; copiesOff: boolean }) {
  if (rows.length === 0) return null;
  return (
    <Card title="Copies (CC)" subtitle={copiesOff ? "Not sent the completed documents" : undefined} className="esg-signers">
      <DataTable<CopyRow> columns={COLUMNS} columnWidths={WIDTHS} keepKeys={["email"]} rows={rows} rowKey={(row) => row.id} />
    </Card>
  );
}
