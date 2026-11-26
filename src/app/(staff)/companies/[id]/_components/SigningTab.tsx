import { ButtonLink, Card, DataTable, EmptyState, StatusPill, type DataColumn } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { formatDate } from "@/lib/time/format";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { signedText, type EnvelopeListRow } from "../../../documents/esigning/_components/envelope-list-row";

const COLUMNS: DataColumn<EnvelopeListRow>[] = [
  { key: "status", label: "Status", render: (row) => <StatusPill status={row.status} /> },
  { key: "title", label: "Envelope", render: (row) => <b>{row.title}</b> },
  { key: "signedCount", label: "Details", render: (row) => signedText(row) },
  { key: "sentAt", label: "Sent", render: (row) => (row.sentAt ? formatDate(row.sentAt) : "Not sent") },
  { key: "createdAt", label: "Created", render: (row) => formatDate(row.createdAt) },
];

// The Signing tab: this company's envelopes from the e-signing list. New envelope opens the wizard with this company filled in.
export async function SigningTab({ companyId, ctx }: { companyId: string; ctx: Ctx }) {
  const newEnvelope = (
    <ButtonLink href={"/documents/esigning/new?company=" + encodeURIComponent(companyId)} variant="primary" icon="plus">
      New envelope
    </ButtonLink>
  );
  let result: Awaited<ReturnType<typeof listEnvelopes>>;
  try {
    result = await listEnvelopes(ctx, { companyId });
  } catch (err) {
    if (!(err instanceof PermissionError)) throw err;
    return (
      <Card title="Signing">
        <EmptyState title="No access to e-signing" description="Ask an admin for e-signing access to see this company's envelopes." />
      </Card>
    );
  }
  return (
    <Card title="Signing" subtitle={result.total + (result.total === 1 ? " envelope" : " envelopes")} actions={newEnvelope}>
      <DataTable
        columns={COLUMNS}
        rows={result.rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/esigning/" + row.id}
        emptyText="No envelopes for this company"
        emptyHint="Start a new envelope to send documents for signing."
      />
      {result.total > result.rows.length ? (
        <p className="foot-note">Showing the latest {result.rows.length} of {result.total} envelopes.</p>
      ) : null}
    </Card>
  );
}
