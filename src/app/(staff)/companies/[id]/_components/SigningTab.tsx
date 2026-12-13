import { ButtonLink, Card, EmptyState, ListRow, StatusPill } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { formatDate } from "@/lib/time/format";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { signedText } from "../../../documents/esigning/_components/envelope-list-row";

// The Signing tab (mockup): a list of this company's envelopes, each row opening the envelope, with "k of n signed ·
// sent" under the name and the status on the right. The envelope's Back returns to this tab. New envelope (the card's button) opens the wizard with this company filled in, and ?back= returns here.
export async function SigningTab({ companyId, ctx }: { companyId: string; ctx: Ctx }) {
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
    <Card
      title="Signing"
      subtitle="Envelopes for this company"
      actions={
        <ButtonLink href={"/documents/esigning/new?company=" + encodeURIComponent(companyId) + "&back=" + encodeURIComponent("/companies/" + companyId + "?tab=signing")} icon="plus" size="sm">
          New envelope
        </ButtonLink>
      }
    >
      <div className="list">
        {result.rows.map((row) => (
          <ListRow
            key={row.id}
            href={"/documents/esigning/" + row.id + "?back=" + encodeURIComponent("/companies/" + companyId + "?tab=signing")}
            title={row.title}
            subtitle={signedText(row) + " · " + (row.sentAt ? "sent " + formatDate(row.sentAt) : "not sent")}
            right={<StatusPill status={row.status} />}
          />
        ))}
        {result.rows.length === 0 ? <div className="empty">No envelopes</div> : null}
      </div>
      {result.total > result.rows.length ? (
        <p className="foot-note">Showing the latest {result.rows.length} of {result.total} envelopes.</p>
      ) : null}
    </Card>
  );
}
