import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreviewBanner } from "@/components/public/PreviewBanner";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { PublicFormView } from "@/app/(public)/f/[publicId]/_components/PublicFormView";
import { loadFormPreview } from "../../_lib/load-form-preview";
import { safeBackHref } from "../../_lib/safe-back-href";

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
  const back = safeBackHref((await searchParams).back, "/documents/forms/" + id);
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
      <div className="pv-stage">
        <PublicFormView form={preview.form} preview />
      </div>
    </>
  );
}
