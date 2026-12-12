import type { Metadata } from "next";
import { PublicFooter } from "@/components/public/PublicFooter";
import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { firstParam } from "@/lib/url/first-param";
import { loadPublicRequest } from "@/server/requests/public/load-public-request";
import { parseNoticeCode } from "@/server/requests/public/parse-notice-code";
import { resolveRequestByToken } from "@/server/requests/public/resolve-request-by-token";
import { PublicRequestView } from "./_components/PublicRequestView";
import { PublicStateCard } from "./_components/PublicStateCard";
import { PublicThanksCard } from "./_components/PublicThanksCard";

export const metadata: Metadata = { title: "Documents requested · Oakportal" };

// The client's checklist, opened from the secure link. Plain HTML: uploads post to the route under upload/.
export default async function Page(props: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ msg?: string | string[] }>;
}) {
  const { token } = await props.params;
  const search = await props.searchParams;
  const link = await resolveRequestByToken(token);
  const view = link ? await loadPublicRequest(makeClientLinkCtx(link.workspaceId, "Client link", link.requestId)) : null;
  // A link that does not work names no firm.
  if (!link || !view || view.state === "inactive") {
    return (
      <>
        <PublicStateCard state="inactive" />
        <PublicFooter />
      </>
    );
  }
  const firm = await getWorkspaceFirm(link.workspaceId);
  const card =
    view.state === "expired" || view.state === "cancelled" ? (
      <PublicStateCard state={view.state} />
    ) : view.state === "done" ? (
      <PublicThanksCard companyName={view.companyName} />
    ) : (
      <PublicRequestView token={token} view={view} notice={parseNoticeCode(firstParam(search.msg))} />
    );
  return (
    <>
      {card}
      <PublicFooter firmName={firm.name} />
    </>
  );
}
