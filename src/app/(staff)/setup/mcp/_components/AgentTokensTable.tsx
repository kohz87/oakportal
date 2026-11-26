import { DataTable, Pill, type DataColumn } from "@/components/ui";
import type { TokenDisplayRow } from "../_lib/token-rows";
import { RevokeTokenButton } from "./RevokeTokenButton";

const COLUMNS: readonly DataColumn<TokenDisplayRow>[] = [
  { key: "name", label: "Agent", render: (row) => <b>{row.name}</b> },
  { key: "prefixText", label: "Token", width: "nowrap", render: (row) => <code>{row.prefixText}</code> },
  { key: "toolCount", label: "Tools", numeric: true },
  { key: "created", label: "Created", width: "nowrap" },
  { key: "expires", label: "Expires", width: "nowrap" },
  { key: "lastUsed", label: "Last used", width: "nowrap" },
  { key: "status", label: "Status", width: "nowrap", render: (row) => <Pill tone={row.status.tone}>{row.status.label}</Pill> },
];

// Agent tokens with their status. Only active tokens can be revoked; the clear token is never shown here.
export function AgentTokensTable({ rows }: { rows: readonly TokenDisplayRow[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.id}
      rowActions={(row) => (row.canRevoke ? <RevokeTokenButton tokenId={row.id} name={row.name} /> : null)}
      emptyText="No agent tokens yet"
      emptyHint="Connect an agent to make its first token."
    />
  );
}
