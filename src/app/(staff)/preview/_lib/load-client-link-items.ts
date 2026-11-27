import type { Ctx } from "@/lib/ctx/types";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { listRequestsForCompany } from "@/server/requests/list-requests-for-company";
import { orEmpty } from "./or-empty";

export interface ClientLinkItem {
  key: string;
  kind: "sign" | "upload";
  title: string;
  detail: string;
  label: string;
  href: string;
}

// What a client of one company would have left to do: envelopes waiting for signatures and document requests still open.
// Each item opens the existing single-item client preview. Reads only; a missing permission just leaves that kind out.
export async function loadClientLinkItems(ctx: Ctx, companyId: string): Promise<ClientLinkItem[]> {
  const [envelopes, requests] = await Promise.all([
    orEmpty(listEnvelopes(ctx, { companyId, status: "wait" }).then((result) => result.rows)),
    orEmpty(listRequestsForCompany(ctx, companyId)),
  ]);
  const back = "?back=" + encodeURIComponent("/preview?company=" + companyId);
  return [
    ...envelopes.map((row): ClientLinkItem => ({
      key: "envelope-" + row.id,
      kind: "sign",
      title: "Sign " + row.title,
      detail: row.signedCount + " of " + row.signerCount + " signed",
      label: "Review and sign",
      href: "/preview/envelope/" + row.id + back,
    })),
    ...requests
      .filter((row) => row.status !== "REQUEST_RESOLVED" && row.status !== "REQUEST_CANCELLED" && row.sentAt !== null)
      .map((row): ClientLinkItem => {
        const waiting = row.items.filter((item) => item.status !== "RECEIVED").length;
        return {
          key: "request-" + row.id,
          kind: "upload",
          title: row.title,
          detail: waiting + (waiting === 1 ? " document" : " documents") + " still needed",
          label: "Upload files",
          href: "/preview/request/" + row.id + back,
        };
      }),
  ];
}
