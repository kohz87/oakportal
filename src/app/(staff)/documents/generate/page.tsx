import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { draftWorkflowHref } from "@/lib/links/draft-workflow-href";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { maySendForSigning } from "@/server/generation/signing/may-send-for-signing";
import { mayStartAgreement } from "@/server/agreements/may-start-agreement";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { findMadeFromDraft } from "@/server/generation/drafts/find-made-from-draft";
import { findGenerationCompany } from "@/server/generation/find-generation-company";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { readCompanyScope } from "../../_shared/read-company-scope";
import { atFromAddress } from "./_lib/at-from-address";
import { MADE_NOTHING_HREF } from "./_lib/made-nothing-href";
import { resolveInitialCompany } from "./_lib/resolve-initial-company";
import { DraftWorkflow } from "./_components/DraftWorkflow";
import { GeneratePage } from "./_components/GeneratePage";

export const metadata: Metadata = { title: "Generate documents · Oakportal" };

// Choose the documents and companies, fill in and edit every document before it is made, and go on to e-signing with them.
// A batch keeps itself as a draft; ?draft=<id> goes on with one of the person's own (?at=: at that document), and
// ?document=<id> with a document that is made and those made with it.
type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const query = await searchParams;
  const preselected = query.template;
  const draftParam = query.draft;
  const companyParam = typeof query.companyId === "string" && query.companyId !== "" ? query.companyId : null;
  const ctx = await requireCtx();
  if (typeof query.document === "string") return <DraftWorkflow ctx={ctx} documentId={query.document} />;
  const [sources, canSend, canStartAgreement, ai, barCompany, resume] = await Promise.all([
    listGenerationSources(ctx),
    maySendForSigning(ctx),
    mayStartAgreement(ctx),
    findConnectorInUse(ctx, "AI").catch(() => null),
    companyParam === null ? readCompanyScope(ctx) : undefined,
    typeof draftParam === "string"
      ? getWizardDraft(ctx, draftParam).catch((err: unknown) => {
          if (err instanceof NotFoundError) return undefined;
          throw err;
        })
      : undefined,
  ]);
  // ?companyId= starts the batch with that company picked (see resolveInitialCompany), else the company of the top bar does; a saved draft being resumed keeps its own companies.
  const { companies, initialCompanyId } = resume
    ? { companies: sources.companies, initialCompanyId: undefined }
    : await resolveInitialCompany(companyParam ?? barCompany ?? null, sources.companies, (companyId) => findGenerationCompany(ctx, companyId));
  // A draft that is not there any more was made into documents, or deleted.
  const madeId = typeof draftParam === "string" && !resume ? await findMadeFromDraft(ctx, draftParam) : null;
  const goneHref = typeof draftParam !== "string" || resume ? undefined : madeId ? draftWorkflowHref(madeId) : MADE_NOTHING_HREF;
  return (
    <GeneratePage
      asked={randomUUID()}
      draft={typeof draftParam === "string" ? draftParam : null}
      goneHref={goneHref}
      templates={sources.templates}
      presets={sources.presets}
      companies={companies}
      {...(companyParam === null ? { barCompanyId: initialCompanyId } : { initialCompanyId })}
      userId={ctx.userId}
      canSend={canSend}
      canStartAgreement={canStartAgreement}
      aiOn={ai?.connector != null}
      initialAt={atFromAddress(query.at)}
      initialTemplateId={typeof preselected === "string" ? preselected : undefined}
      resume={resume}
    />
  );
}
