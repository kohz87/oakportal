import type { Metadata } from "next";
import { headers } from "next/headers";
import { NotActiveCard } from "@/components/public/NotActiveCard";
import { PublicFooter } from "@/components/public/PublicFooter";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { firstParam } from "@/lib/url/first-param";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { loadOtherSignatures, type OtherSignatureRow } from "@/server/esigning/public/load-other-signatures";
import { loadSignerSenderName } from "@/server/esigning/public/load-signer-sender-name";
import { loadSignerNextSteps } from "@/server/esigning/public/load-signer-next-steps";
import { loadLinkContext } from "./_lib/load-link-context";
import { SIGNING_NOTICE_TEXT, type SigningNoticeCode } from "./_lib/signing-notice";
import { parseFieldProblems } from "./_lib/parse-field-problems";
import { SigningPageView } from "./_components/SigningPageView";

export const metadata: Metadata = { title: "Sign a document · Oakportal" };

// The signing page for one recipient. Every write is a plain form posted to a route handler under this link; filling the fields
// on the document needs JavaScript.
export default async function SignLinkPage(props: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ msg?: string | string[]; f?: string | string[] }>;
}) {
  const { token } = await props.params;
  const search = await props.searchParams;
  const requestHeaders = await headers();
  const link = await loadLinkContext(token, requestHeaders.get("cookie")).catch(() => null);
  if (!link) {
    return (
      <>
        <NotActiveCard />
        <PublicFooter />
      </>
    );
  }
  const firm = await getWorkspaceFirm(link.ctx.workspaceId);
  const raw = firstParam(search.msg);
  const notice = raw && raw in SIGNING_NOTICE_TEXT ? (raw as SigningNoticeCode) : null;
  // Only a finished page says what happens next, so the other pages do not read it.
  const { state } = link.session;
  const next =
    state === "consent" || state === "code" || state === "sign"
      ? undefined
      : await loadSignerNextSteps(link.ctx, { envelopeId: link.envelopeId, recipientId: link.recipientId, accessVerified: link.accessVerified });
  // Who sent it and what others have already signed are read only for the signing screen itself, so after the access code.
  const signing = state === "sign" && link.accessVerified;
  const senderName = signing
    ? await loadSignerSenderName(link.ctx, { envelopeId: link.envelopeId, recipientId: link.recipientId, accessVerified: link.accessVerified })
    : null;
  // The document can still be signed when these pictures cannot be read.
  const others = signing
    ? await loadOtherSignatures(link.ctx, { recipientId: link.recipientId, accessVerified: link.accessVerified, now: link.now }).catch(
        (err: unknown): OtherSignatureRow[] => {
          logUnexpectedError("Could not load the other signatures", err);
          return [];
        },
      )
    : [];
  return (
    <>
      <SigningPageView token={token} link={link} notice={notice} problems={parseFieldProblems(search.f)} next={next} senderName={senderName} others={others} />
      <PublicFooter firmName={firm.name} />
    </>
  );
}
