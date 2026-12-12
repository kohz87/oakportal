import { Card, DataTable, EmptyState, StatusPill, type DataColumn } from "@/components/ui";
import type { EnvelopeView } from "../_lib/envelope-types";
import { signerRows, type SignerRowData } from "../_lib/signer-rows";
import { CopyAllLinksButton } from "./CopyAllLinksButton";
import { SignerActions } from "./SignerActions";

const COLUMNS: readonly DataColumn<SignerRowData>[] = [
  {
    key: "name",
    label: "Signer",
    // One line for a signer with nothing to add; a second line only says what is holding them up or how their link reaches them.
    render: (row) => (
      <span>
        <b>{row.name}</b> <span className="esg-muted">· {row.role}</span>
      </span>
    ),
    sub: (row) => (row.note ? <span className={row.declined ? "esg-declined" : undefined}>{row.note}</span> : null),
  },
  { key: "email", label: "Email" },
  { key: "status", label: "Status", width: "nowrap", render: (row) => (row.status ? <StatusPill status={row.status} /> : "—") },
  { key: "viewed", label: "Viewed", width: "nowrap" },
  { key: "signed", label: "Signed", width: "nowrap" },
];

const SUBTITLES: Record<string, string> = { SEQUENTIAL: "Signing one by one", MIXED: "Signing in groups" };

// The signers, one line each, with what can still be done for each in the row; the CC people follow in the same columns.
export function SignersCard({ envelope, sendsBy, canUpdate }: { envelope: EnvelopeView; sendsBy: string; canUpdate: boolean }) {
  const rows = signerRows(envelope, sendsBy);
  const live = envelope.status === "SENT" || envelope.status === "IN_PROGRESS";
  // A completed envelope has one thing left to do: unlock a signer who is locked out of their files.
  const unlockOnly = envelope.status === "COMPLETED" && rows.some((row) => row.actions?.signer.locked);
  const acts = canUpdate && (live || unlockOnly);
  const copyAll = canUpdate && live && sendsBy !== "EMAIL" && rows.some((row) => row.copyable);
  return (
    <Card
      id="signers"
      title="Signers"
      subtitle={SUBTITLES[envelope.signingOrder] ?? "Everyone signs at once"}
      actions={copyAll ? <CopyAllLinksButton envelopeId={envelope.id} /> : undefined}
      flush
    >
      {rows.length === 0 ? (
        <EmptyState title="No signers" description="No signers on this envelope." />
      ) : (
        <DataTable<SignerRowData>
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.id}
          rowActions={
            acts
              ? (row) => (row.actions ? <SignerActions envelopeId={envelope.id} deliveryMethod={sendsBy} {...row.actions} /> : null)
              : undefined
          }
        />
      )}
    </Card>
  );
}
