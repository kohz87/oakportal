import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listReturnedScopes } from "@/server/agreements/list-returned-scopes";
import { listScopeProblems } from "@/server/agreements/list-scope-problems";
import { loadAgreement } from "@/server/agreements/load-agreement";
import { loadAgreementEnvelope } from "@/server/agreements/load-agreement-envelope";
import { loadReplaceChoices } from "@/server/agreements/load-replace-choices";
import { loadWhoSignsAgreement } from "@/server/agreements/load-who-signs-agreement";
import { listAgreementDocuments } from "@/server/generation/agreement/list-agreement-documents";
import { BatchWaiting } from "../_components/BatchWaiting";
import { batchBackHref } from "../_lib/batch-back-href";
import { AgreementActivationCard } from "./_components/AgreementActivationCard";
import { AgreementDraftEditor } from "./_components/AgreementDraftEditor";
import { AgreementItemsCard } from "./_components/AgreementItemsCard";
import { AgreementLetterCard } from "./_components/AgreementLetterCard";
import { AgreementSigningCard } from "./_components/AgreementSigningCard";
import { AgreementSummaryCard } from "./_components/AgreementSummaryCard";
import { ScopeProblemsCard } from "./_components/ScopeProblemsCard";

export const metadata: Metadata = { title: "Service agreement · Oakportal" };

// One service agreement: its terms, services and fees (editable while a draft), the letter, signing and activation.
export default async function Page(props: { params: Promise<{ id: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await props.params;
  const batch = batchBackHref((await props.searchParams)?.back);
  let ctx: Ctx;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  let view: Awaited<ReturnType<typeof loadAgreement>>;
  try {
    view = await loadAgreement(ctx, id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof PermissionError) {
      return (
        <section className="card">
          <EmptyState title="You cannot see this agreement" description={err.message} />
        </section>
      );
    }
    throw err;
  }
  const [envelope, scopeProblems, returned, canUpdate, canOpen, documents] = await Promise.all([
    loadAgreementEnvelope(ctx, view.generatedDocumentId),
    listScopeProblems(ctx, id),
    listReturnedScopes(ctx, id),
    hasPermission(ctx, "billing", "update"),
    hasPermission(ctx, "partials", "read"),
    listAgreementDocuments(ctx, id),
  ]);
  const [people, choices] = await Promise.all([loadWhoSignsAgreement(ctx, view, envelope), view.status === "DRAFT" ? loadReplaceChoices(ctx, view) : null]);
  return (
    <>
      <PageHead
        back={batch ?? "/money/agreements"}
        breadcrumb={<Link href={"/companies/" + view.primaryCompanyId + "?tab=billing&more=1#billing-fees"}>{view.primaryCompanyName}</Link>}
        title="Service agreement"
        subtitle={view.documentTitle}
      />
      {batch ? <BatchWaiting href={batch} isStarted /> : null}
      <div className="grid min-340">
        <AgreementSummaryCard view={view} people={people} />
        <AgreementActivationCard view={view} documents={documents} />
      </div>
      <ScopeProblemsCard agreementId={id} problems={scopeProblems} returned={returned} canChange={canUpdate && ctx.actor !== "agent"} status={view.status} canOpen={canOpen} />
      {view.status === "DRAFT" ? <AgreementDraftEditor view={view} choices={choices} /> : <AgreementItemsCard view={view} />}
      <div className="grid min-340">
        <AgreementLetterCard view={view} documents={documents} />
        <AgreementSigningCard view={view} envelope={envelope} documents={documents} />
      </div>
    </>
  );
}
