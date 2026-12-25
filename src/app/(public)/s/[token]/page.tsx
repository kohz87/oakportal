import type { Metadata } from "next";
import { headers } from "next/headers";
import { NotActiveCard } from "@/components/public/NotActiveCard";
import { PublicFooter } from "@/components/public/PublicFooter";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { firstParam } from "@/lib/url/first-param";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { loadOtherSignatures } from "@/server/esigning/public/load-other-signatures";
import { othersStillFilling } from "@/server/esigning/public/others-still-filling";
import { loadSignerSenderName } from "@/server/esigning/public/load-signer-sender-name";
import { loadSignerNextSteps } from "@/server/esigning/public/load-signer-next-steps";
import { loadDraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { loadSignerFinish } from "@/server/esigning/public/load-signer-finish";
import { loadLinkContext } from "./_lib/load-link-context";
import { loadStaffSigning } from "./_lib/load-staff-signing";
import { SIGNING_NOTICE_TEXT, type SigningNoticeCode } from "./_lib/signing-notice";
import { parseFieldProblems } from "./_lib/parse-field-problems";
import { SigningPageView } from "./_components/SigningPageView";

export const metadata: Metadata = { title: "Sign a document · Oakportal" };

// The signing page for one recipient. Writes are plain forms posted to route handlers under this link, except saved progress, which
// the page sends as the signer works; filling the fields on the document needs JavaScript.
export default async function SignLinkPage(props: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ msg?: string | string[]; f?: string | string[]; auto?: string | string[] }>;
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
  // The document can still be signed when these cannot be read (null), and the page says so.
  const others = signing
    ? await loadOtherSignatures(link.ctx, { recipientId: link.recipientId, accessVerified: link.accessVerified, now: link.now }).catch(
        (err: unknown) => {
          logUnexpectedError("Could not load the other signatures", err);
          return null;
        },
      )
    : [];
  const othersFilling =
    signing && (await othersStillFilling(link.ctx, { envelopeId: link.envelopeId, recipientId: link.recipientId, documentIds: link.session.documents.map((doc) => doc.id) }));
  // The saved progress. When it cannot be read the document can still be signed, and nothing is saved over it.
  const draft = signing
    ? await loadDraftAnswers(link.ctx, { recipientId: link.recipientId, accessVerified: link.accessVerified, now: link.now }).catch((err: unknown) => {
        logUnexpectedError("Could not load the saved progress", err);
        return null;
      })
    : undefined;
  const finish =
    state === "signed" || state === "completed"
      ? await loadSignerFinish(link.ctx, { envelopeId: link.envelopeId, recipientId: link.recipientId, accessVerified: link.accessVerified, now: link.now }).catch(
          (err: unknown) => {
            logUnexpectedError("Could not load the finish screen", err);
            return null;
          },
        )
      : null;
  const staff = await loadStaffSigning(link, firstParam(search.auto) === "1");
  return (
    <>
      <SigningPageView
        token={token}
        link={link}
        notice={staff.notice ?? notice}
        problems={parseFieldProblems(search.f)}
        next={next}
        senderName={senderName}
        others={others ?? []}
        othersNote={others === null ? "unread" : othersFilling ? "filling" : null}
        draft={draft}
        finish={finish}
        saved={staff.saved}
        auto={staff.auto}
      />
      <PublicFooter firmName={firm.name} />
    </>
  );
}
