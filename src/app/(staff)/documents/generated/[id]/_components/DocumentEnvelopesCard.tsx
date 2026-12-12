import Link from "next/link";
import { Card, EmptyState, StatusPill } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { DocumentEnvelopeRow } from "@/server/generation/list-document-envelopes";
import { envelopeStatusLabel } from "@/server/esigning/envelope-status-label";

export interface DocumentEnvelopesCardProps {
  envelopes: DocumentEnvelopeRow[] | null;
}

// The e-signing envelopes made from this document. null means the person may not read e-signing.
export function DocumentEnvelopesCard({ envelopes }: DocumentEnvelopesCardProps) {
  return (
    <Card title="E-signing envelopes">
      {envelopes === null ? (
        <EmptyState title="Not available" description="Your role cannot see e-signing envelopes." />
      ) : envelopes.length === 0 ? (
        <EmptyState title="No envelopes yet" description="Send this document for signing once it is finalized." />
      ) : (
        <div className="list">
          {envelopes.map((envelope) => (
            <Link key={envelope.id} className="li" href={"/documents/esigning/" + envelope.id} prefetch={false}>
              <span className="a">
                <b>{envelope.title}</b>
                <span>{formatDateTime(envelope.createdAt)}</span>
              </span>
              <StatusPill status={envelopeStatusLabel(envelope.status)} />
            </Link>
          ))}
        </div>
      )}
    </Card>
  );
}
