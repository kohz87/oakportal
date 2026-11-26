import type { Metadata } from "next";
import { headers } from "next/headers";
import { NotActiveCard } from "@/components/public/NotActiveCard";
import { firstParam } from "@/lib/url/first-param";
import { loadLinkContext } from "./_lib/load-link-context";
import { SIGNING_NOTICE_TEXT, type SigningNoticeCode } from "./_lib/signing-notice";
import { SigningPageView } from "./_components/SigningPageView";

export const metadata: Metadata = { title: "Sign a document · Oakportal" };

// The signing page for one recipient. Plain HTML: every action posts to a route handler under this link.
export default async function SignLinkPage(props: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ msg?: string | string[] }>;
}) {
  const { token } = await props.params;
  const search = await props.searchParams;
  const requestHeaders = await headers();
  const link = await loadLinkContext(token, requestHeaders.get("cookie")).catch(() => null);
  if (!link) return <NotActiveCard />;
  const raw = firstParam(search.msg);
  const notice = raw && raw in SIGNING_NOTICE_TEXT ? (raw as SigningNoticeCode) : null;
  return <SigningPageView token={token} link={link} notice={notice} />;
}
