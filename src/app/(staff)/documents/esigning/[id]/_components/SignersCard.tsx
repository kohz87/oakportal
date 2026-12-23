import { Card, DataTable, EmptyState, StatusPill, type DataColumn } from "@/components/ui";
import { breakableEmail } from "@/app/(staff)/_shared/breakable-email";
import type { EnvelopeView } from "../_lib/envelope-types";
import { signerRows, type SignerRowData } from "../_lib/signer-rows";
import { CopyAllLinksButton } from "./CopyAllLinksButton";
import { SignerActions } from "./SignerActions";

const COLUMNS: readonly DataColumn<SignerRowData>[] = [
  {
    key: "name",
    label: "Signer",
    // One line for a signer with nothing to add; a second line says what is holding them up, or the ID of their signature.
    render: (row) => (
      <span>
        <b>{row.name}</b> <span className="esg-muted">· {row.role}</span>
      </span>
    ),
    sub: (row) =>
      row.note ? <span className={row.declined ? "esg-declined" : undefined}>{row.note}</span> : row.signatureId ? <span>Signature ID <span className="mono">{row.signatureId}</span></span> : null,
  },
  { key: "email", label: "Email", render: (row) => breakableEmail(row.email) },
  { key: "status", label: "Status", width: "nowrap", render: (row) => <StatusPill status={row.status} /> },
  { key: "viewed", label: "Viewed", width: "nowrap" },
  { key: "signed", label: "Signed", width: "nowrap" },
];

// No column is clipped or hidden, and nothing scrolls sideways: the name, the email and the two times may wrap, and below 1440px the email
// goes under the name and Signed under Viewed (esigning-envelope.css). The rem values are each column's least width there, low enough that
// the table is never forced wider than its card.
const WIDTHS = { name: "7rem", email: "8rem", status: "6rem", viewed: "6rem", signed: "6rem" };
const KEEP = ["email", "status", "viewed", "signed"];

const SUBTITLES: Record<string, string> = { SEQUENTIAL: "Signing one by one", MIXED: "Signing in groups" };

// The signers, one line each, with what can still be done for each in the row.
export function SignersCard({ envelope, sendsBy, canUpdate }: { envelope: EnvelopeView; sendsBy: string; canUpdate: boolean }) {
  const rows = signerRows(envelope, sendsBy);
  const live = envelope.status === "SENT" || envelope.status === "IN_PROGRESS";
  // A completed envelope has one thing left to do: unlock a signer who is locked out of their files.
  const unlockOnly = envelope.status === "COMPLETED" && rows.some((row) => row.actions.signer.locked);
  const acts = canUpdate && (live || unlockOnly);
  const copyAll = canUpdate && live && sendsBy !== "EMAIL" && rows.some((row) => row.copyable);
  return (
    <Card
      id="signers"
      title="Signers"
      subtitle={SUBTITLES[envelope.signingOrder] ?? "Everyone signs at once"}
      actions={copyAll ? <CopyAllLinksButton envelopeId={envelope.id} /> : undefined}
      className="esg-signers"
    >
      {rows.length === 0 ? (
        <EmptyState title="No signers" description="No signers on this envelope." />
      ) : (
        <DataTable<SignerRowData>
          columns={COLUMNS}
          columnWidths={WIDTHS}
          keepKeys={KEEP}
          rows={rows}
          rowKey={(row) => row.id}
          rowActions={
            acts
              ? (row) => <SignerActions envelopeId={envelope.id} deliveryMethod={sendsBy} {...row.actions} />
              : undefined
          }
        />
      )}
    </Card>
  );
}
