import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreviewBanner } from "@/components/public/PreviewBanner";
import { PageHead } from "@/components/ui";
import { safeBackHref } from "@/lib/surface/safe-back-href";
import { requireCtx } from "@/lib/auth/require-ctx";
import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
import { NotFoundError } from "@/lib/errors";
import { getRequest } from "@/server/requests/get-request";
import { loadPublicRequest } from "@/server/requests/public/load-public-request";
import { PublicRequestView } from "@/app/(public)/r/[token]/_components/PublicRequestView";
import { PublicStateCard } from "@/app/(public)/r/[token]/_components/PublicStateCard";
import { PublicThanksCard } from "@/app/(public)/r/[token]/_components/PublicThanksCard";

export const metadata: Metadata = { title: "Preview as client · Oakportal" };

// What the client sees on a document request link, for staff with document access. It reads the request by id and
// never touches the link token. Nothing is written: no view is recorded, nothing is sent, nothing is marked as opened.
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const back = safeBackHref((await searchParams).back, "/companies");
  const ctx = await requireCtx();
  try {
    await getRequest(ctx, id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const view = await loadPublicRequest(makeClientLinkCtx(ctx.workspaceId, "Preview", id));
  return (
    <>
      <PageHead breadcrumb="Documents" title="Preview as client" subtitle="The document request page, as the client sees it" />
      <PreviewBanner backHref={back} />
      <div className="pv-stage">
        {view.state === "inactive" || view.state === "expired" || view.state === "cancelled" ? (
          <PublicStateCard state={view.state} />
        ) : view.state === "done" ? (
          <PublicThanksCard companyName={view.companyName} />
        ) : (
          <PublicRequestView token="" view={view} notice={null} preview />
        )}
      </div>
    </>
  );
}
