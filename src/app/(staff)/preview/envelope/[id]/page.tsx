import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PreviewBanner } from "@/components/public/PreviewBanner";
import { PageHead } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { firstParam } from "@/lib/url/first-param";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { loadSigningSession } from "@/server/esigning/public/load-signing-session";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { SigningPageView } from "@/app/(public)/s/[token]/_components/SigningPageView";
import { safeBackHref } from "../../_lib/safe-back-href";

export const metadata: Metadata = { title: "Preview as client · Oakportal" };

// The signing page as one signer sees it, for staff with e-signing access. It reads the envelope by id and never
// touches a signing link or token. The one-time code is treated as passed, so the preview shows the page behind it.
// Nothing is written: no consent, no view, no code mail, no event.
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const ctx = await requireCtx();
  let envelope;
  try {
    envelope = await getEnvelope(ctx, { envelopeId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const back = safeBackHref(query.back, "/documents/esigning/" + id);
  const signers = envelope.recipients.filter((recipient) => recipient.type === "SIGNER");
  const chosen = signers.find((signer) => signer.id === firstParam(query.recipient)) ?? signers[0];
  const header = <PageHead breadcrumb="Documents" title="Preview as client" subtitle="The signing page, as the signer sees it" />;
  if (!chosen) {
    return (
      <>
        {header}
        <PreviewBanner backHref={back} />
        <p className="foot-note">This envelope has no signers yet. Add a signer to preview their page.</p>
      </>
    );
  }
  const now = new Date();
  const link = publicSigningCtx(ctx.workspaceId, "Preview", chosen.id);
  const session = await loadSigningSession(link, { recipientId: chosen.id, accessVerified: true, now });
  return (
    <>
      {header}
      <PreviewBanner backHref={back}>
        {signers.length > 1 ? (
          <nav className="seg" aria-label="Signer">
            {signers.map((signer) => (
              <Link
                key={signer.id}
                href={"/preview/envelope/" + id + "?recipient=" + signer.id + "&back=" + encodeURIComponent(back)}
                className={cx(signer.id === chosen.id && "on")}
                aria-current={signer.id === chosen.id ? "page" : undefined}
              >
                {signer.name}
              </Link>
            ))}
          </nav>
        ) : null}
      </PreviewBanner>
      <div className="pv-stage">
        <SigningPageView
          token=""
          link={{ ctx: link, envelopeId: id, recipientId: chosen.id, accessVerified: true, session, now }}
          notice={null}
          preview={{ envelopeId: id }}
        />
      </div>
    </>
  );
}
