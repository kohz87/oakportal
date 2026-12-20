import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreviewBanner } from "@/components/public/PreviewBanner";
import { FieldWarning, PageHead } from "@/components/ui";
import { unsupportedConditionsText } from "@/app/(staff)/documents/forms/_lib/unsupported-conditions-text";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { PreviewFormPages } from "../../_components/PreviewFormPages";
import { PreviewModeBar } from "../../_components/PreviewModeBar";
import { readPreviewView } from "../../_lib/read-preview-view";
import { loadFormPreview } from "../../_lib/load-form-preview";
import { safeBackHref } from "@/lib/surface/safe-back-href";

export const metadata: Metadata = { title: "Preview as client · Oakportal" };

// The public form as a respondent sees it, for staff with forms access. It reads the form by id (no public link, no
// draft). Nothing is written: no view is counted, nothing is saved or submitted.
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const back = safeBackHref(query.back, "/documents/forms/" + id);
  const view = readPreviewView(query.view);
  const ctx = await requireCtx();
  let preview;
  try {
    preview = await loadFormPreview(ctx, id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  return (
    <>
      <PageHead breadcrumb="Documents" title="Preview as client" subtitle="The public form, as a respondent sees it" />
      <PreviewBanner backHref={back} />
      {preview.status !== "PUBLISHED" ? (
        <p className="foot-note" role="note">
          Clients cannot open this form yet because it is not published.
        </p>
      ) : null}
      <FieldWarning>{unsupportedConditionsText(preview.unsupportedConditionCount)}</FieldWarning>
      {preview.optionProblemLines.map((line, index) => (
        <FieldWarning key={index}>{line}</FieldWarning>
      ))}
      <PreviewModeBar formId={id} view={view} back={back} />
      <div className={"pv-stage" + (view === "phone" ? " pv-phone" : "")}>
        <PreviewFormPages form={preview.form} reviewStep={preview.reviewStep} />
      </div>
    </>
  );
}
