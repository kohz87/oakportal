import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { formatRelativeDateTime } from "@/lib/time/format";
import { getDraft } from "@/server/forms/get-draft";
import { getDraftResumeUrl } from "@/server/forms/get-draft-resume-url";
import { getForm } from "@/server/forms/get-form";
import { formatExpiryDate } from "../../../_lib/format-expiry-date";
import { CopyLinkButton } from "../../../_components/CopyLinkButton";
import { DraftReminderButtons } from "./_components/DraftReminderButtons";
import { DeleteDraftButton } from "./_components/DeleteDraftButton";
import { DraftAnswersCard } from "./_components/DraftAnswersCard";
import { DraftProgressCard } from "./_components/DraftProgressCard";

export const metadata: Metadata = { title: "Saved draft · Oakportal" };

// One saved draft: how far the person got, the answers so far (read only), and the resume link to copy.
export default async function Page(props: { params: Promise<{ id: string; did: string }> }) {
  const { id, did } = await props.params;
  const ctx = await requireCtx();
  let view;
  let formTitle: string;
  let resumeUrl: string;
  try {
    view = await getDraft(ctx, id, did);
    formTitle = (await getForm(ctx, id)).title;
    resumeUrl = await getDraftResumeUrl(ctx, id, did);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const { draft, fields, progress } = view;
  const answers = (draft.answers && typeof draft.answers === "object" ? draft.answers : {}) as Record<string, unknown>;
  const who = draft.respondentName ?? draft.respondentEmail ?? "Unnamed respondent";
  return (
    <>
      <PageHead
        breadcrumb={
          <>
            <Link href="/documents/forms">Forms</Link> / <Link href={"/documents/forms/" + id}>{formTitle}</Link> / Saved draft
          </>
        }
        title={who}
        subtitle={"Saved " + formatRelativeDateTime(draft.lastSavedAt) + " · " + progress + "% done · link expires " + formatExpiryDate(draft.expiresAt)}
        actions={
          <>
            <DeleteDraftButton formId={id} draftId={did} />
            <DraftReminderButtons formId={id} draftId={did} />
          </>
        }
      />
      <div className="row">
        <div className="grow">
          <DraftProgressCard fields={fields} answers={answers} progress={progress} />
        </div>
        <div className="side-col">
          <DraftAnswersCard fields={fields} answers={answers} />
          <Card title="Resume link" subtitle="The respondent continues where they stopped">
            <div className="acts">
              <CopyLinkButton url={resumeUrl} label="Copy resume link" size="sm" />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
