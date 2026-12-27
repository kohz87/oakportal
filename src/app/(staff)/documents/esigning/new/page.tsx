import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { firstParam } from "@/lib/url/first-param";
import { safeBackHref } from "@/lib/surface/safe-back-href";
import { readCompanyScope } from "../../../_shared/read-company-scope";
import { NewEnvelopeWizard } from "./_components/NewEnvelopeWizard";
import { loadOpenPlaces } from "./_data/load-open-places";
import { loadPlaceNotes } from "./_data/load-place-notes";
import { loadDocumentPickers } from "./_data/load-document-pickers";
import { loadPrefillCompany } from "./_data/load-prefill-company";
import { loadPrefillDocuments } from "./_data/load-prefill-documents";
import { loadEnvelopeView } from "./_data/load-envelope-view";
import type { EnvelopeViewData } from "./_lib/envelope-view-data";
import { checkStep } from "./_lib/check-step";
import { ESIGNING_LIST_HREF } from "./_lib/esigning-list-href";
import { findPrefill } from "./_lib/find-prefill";
import { prefillBlockedReason } from "./_lib/prefill-blocked-reason";
import { initialWizardState } from "./_lib/initial-wizard-state";
import { toWizardState } from "./_lib/to-wizard-state";

export const metadata: Metadata = { title: "New envelope · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// The New envelope wizard. ?envelope= resumes a draft; ?doc= and ?generated= start one from a document; ?company= starts one for that company (none means ad hoc), else (with no document) the company picked in the top bar; ?back= is where Cancel returns.
// ?check=1, from where an envelope was made ready (Generate documents), opens it at the first step that needs somebody, or else at the last, where everything is checked before it is sent.
export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const ctx = await requireCtx();
  const envelopeId = firstParam(params.envelope) ?? null;
  const pickers = await loadDocumentPickers(ctx);
  const backHref = safeBackHref(params.back, ESIGNING_LIST_HREF);
  if (!envelopeId) {
    const rows = await loadPrefillDocuments(ctx, firstParam(params.doc), firstParam(params.generated));
    const prefill = findPrefill(rows, firstParam(params.doc), firstParam(params.generated));
    const fromDocument = firstParam(params.doc) || firstParam(params.generated);
    const wanted = firstParam(params.company) || (fromDocument ? undefined : await readCompanyScope(ctx));
    const company = await loadPrefillCompany(ctx, wanted);
    const notice = prefillBlockedReason(rows, firstParam(params.generated), firstParam(params.doc));
    return (
      <NewEnvelopeWizard
        initial={initialWizardState(company?.id ?? null, company?.name ?? null, pickers.alwaysCc)}
        pickers={pickers}
        prefill={prefill}
        notice={notice}
        backHref={backHref}
      />
    );
  }
  let view: EnvelopeViewData;
  try {
    view = await loadEnvelopeView(ctx, envelopeId);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  if (view.status !== "DRAFT") redirect("/documents/esigning/" + envelopeId);
  const saved = { ...toWizardState(view), ...(await loadPlaceNotes(ctx, envelopeId)) };
  const initial = firstParam(params.check) === "1" ? { ...saved, step: checkStep(saved, await loadOpenPlaces(ctx, envelopeId), pickers.mailOff) } : saved;
  return <NewEnvelopeWizard initial={initial} pickers={pickers} prefill={null} backHref={backHref} />;
}
