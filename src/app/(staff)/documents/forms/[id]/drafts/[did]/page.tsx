import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { NotFoundError } from "@/lib/errors";
import { formatRelativeDateTime } from "@/lib/time/format";
import { getDraft } from "@/server/forms/get-draft";
import { getDraftResumeUrl } from "@/server/forms/get-draft-resume-url";
import { getForm } from "@/server/forms/get-form";
import { formatExpiryDate } from "../../../_lib/format-expiry-date";
import { CopyLinkButton } from "../../../_components/CopyLinkButton";
import { listDraftUploads } from "@/server/forms/list-draft-uploads";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { DraftFilesCard } from "./_components/DraftFilesCard";
import { ExtendDraftButton } from "./_components/ExtendDraftButton";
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
  let files: Awaited<ReturnType<typeof listDraftUploads>>;
  try {
    view = await getDraft(ctx, id, did);
    formTitle = (await getForm(ctx, id)).title;
    resumeUrl = await getDraftResumeUrl(ctx, id, did);
    files = await listDraftUploads(ctx, { formId: id, draftId: did });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const { draft, fields, progress } = view;
  const answers = (draft.answers && typeof draft.answers === "object" ? draft.answers : {}) as Record<string, unknown>;
  const canUpdate = await hasPermission(ctx, "forms", "update");
  const canDelete = await hasPermission(ctx, "forms", "delete");
  const who = draft.respondentName ?? draft.respondentEmail ?? "Unnamed respondent";
  return (
    <>
      <PageHead
        back={"/documents/forms/" + id + "?tab=drafts"}
        breadcrumb={
          <>
            <Link href="/documents/forms">Forms</Link> / <Link href={"/documents/forms/" + id}>{formTitle}</Link> / Saved draft
          </>
        }
        title={who}
        subtitle={"Saved " + formatRelativeDateTime(draft.lastSavedAt) + " · " + progress + "% done · link expires " + formatExpiryDate(draft.expiresAt)}
        actions={
          <>
            {canDelete ? <DeleteDraftButton formId={id} draftId={did} backToList /> : null}
            {canUpdate ? <ExtendDraftButton formId={id} draftId={did} currentExpiresOn={singaporeDayKey(draft.expiresAt)} /> : null}
            {canUpdate ? <DraftReminderButtons formId={id} draftId={did} /> : null}
          </>
        }
      />
      <div className="row">
        <div className="grow">
          <DraftProgressCard fields={fields} answers={answers} progress={progress} />
        </div>
        <div className="side-col">
          <DraftAnswersCard fields={fields} answers={answers} />
          <DraftFilesCard formId={id} draftId={did} files={files} labelOf={(key) => fields.find((field) => field.key === key)?.label ?? null} />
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
