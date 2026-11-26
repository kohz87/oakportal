import type { Metadata } from "next";
import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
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
  if (!link) return <PublicStateCard state="inactive" />;
  const view = await loadPublicRequest(makeClientLinkCtx(link.workspaceId, "Client link", link.requestId));
  if (view.state === "inactive") return <PublicStateCard state="inactive" />;
  if (view.state === "expired") return <PublicStateCard state="expired" />;
  if (view.state === "cancelled") return <PublicStateCard state="cancelled" />;
  if (view.state === "done") return <PublicThanksCard companyName={view.companyName} />;
  return <PublicRequestView token={token} view={view} notice={parseNoticeCode(firstParam(search.msg))} />;
}
