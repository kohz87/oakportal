import Link from "next/link";
import { Card, EmptyState, Pill, StatusPill } from "@/components/ui";
import { statusTone } from "@/components/ui/statusTone";
import { formatDateTime } from "@/lib/time/format";
import type { DocumentEnvelopeRow } from "@/server/generation/list-document-envelopes";
import { envelopeStatusLabel } from "@/server/esigning/envelope-status-label";

export interface DocumentEnvelopesCardProps {
  status: string;
  envelopes: DocumentEnvelopeRow[] | null;
  /** Where the draft among them is worked on; null when there is none, or the person may not. */
  draft?: { id: string; href: string } | null;
}

// The e-signing envelopes this document is in, with every document in each. null means the person may not read e-signing.
export function DocumentEnvelopesCard({ status, envelopes, draft = null }: DocumentEnvelopesCardProps) {
  return (
    <Card title="E-signing envelopes">
      {envelopes === null ? (
        <EmptyState title="Not available" description="Your role cannot see e-signing envelopes." />
      ) : envelopes.length === 0 ? (
        <EmptyState title="No envelopes yet" description={status === "FINALIZED" ? "It can be sent for signing now." : status === "ARCHIVED" ? "It is archived. Unarchive it to send it for signing." : "Send this document for signing once it is finalised."} />
      ) : (
        <div className="list">
          {envelopes.map((envelope) => (
            <Link key={envelope.id} className="li gen-envelope" href={draft?.id === envelope.id ? draft.href : "/documents/esigning/" + envelope.id} prefetch={false}>
              <span className="a">
                <b>{envelope.title}</b>
                <span>{formatDateTime(envelope.createdAt)}</span>
              </span>
              {envelope.status === "DRAFT" ? <Pill tone={statusTone("Draft")}>Draft, not sent</Pill> : <StatusPill status={envelopeStatusLabel(envelope.status)} />}
              <span className="gen-envelope-docs">
                {envelope.documents.map((one) => (
                  <span key={one.id}>
                    {one.name}
                    {one.isThis ? <b> (this document)</b> : null}
                  </span>
                ))}
              </span>
            </Link>
          ))}
        </div>
      )}
    </Card>
  );
}
