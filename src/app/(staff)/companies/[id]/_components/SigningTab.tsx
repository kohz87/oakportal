import { ButtonLink, Card, EmptyState, ListRow, Pager, StatusPill } from "@/components/ui";
import { clampPage } from "@/lib/sort/clamp-page";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { formatDate } from "@/lib/time/format";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { ENVELOPE_PAGE_SIZE } from "@/server/esigning/load-envelope-page";
import { signedText } from "../../../documents/esigning/_components/envelope-list-row";

// The Signing tab (mockup): a list of this company's envelopes, each row opening the envelope, with "k of n signed ·
// sent" under the name and the status on the right. The envelope's Back returns to this tab. New envelope (the card's button) opens the wizard with this company filled in, and ?back= returns here.
export async function SigningTab({ companyId, ctx, page = 1 }: { companyId: string; ctx: Ctx; page?: number }) {
  let result: Awaited<ReturnType<typeof listEnvelopes>>;
  try {
    result = await listEnvelopes(ctx, { companyId, page });
    // A page past the end shows the last page, not an empty list.
    const last = clampPage(page, result.total, ENVELOPE_PAGE_SIZE);
    if (last !== page) result = await listEnvelopes(ctx, { companyId, page: last });
  } catch (err) {
    if (!(err instanceof PermissionError)) throw err;
    return (
      <Card title="Signing">
        <EmptyState title="No access to e-signing" description="Ask an admin for e-signing access to see this company's envelopes." />
      </Card>
    );
  }
  // Back from an envelope returns to the page it was opened from.
  const back = encodeURIComponent("/companies/" + companyId + "?tab=signing" + (result.page > 1 ? "&page=" + result.page : ""));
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
            href={"/documents/esigning/" + row.id + "?back=" + back}
            title={row.title}
            subtitle={signedText(row) + " · " + (row.sentAt ? "sent " + formatDate(row.sentAt) : "not sent")}
            right={<StatusPill status={row.status} />}
          />
        ))}
        {result.rows.length === 0 ? <div className="empty">No envelopes</div> : null}
      </div>
      <Pager page={result.page} pageSize={ENVELOPE_PAGE_SIZE} total={result.total} baseHref={"/companies/" + companyId + "?tab=signing"} noun={["envelope", "envelopes"]} label="Envelope pages" />
    </Card>
  );
}
