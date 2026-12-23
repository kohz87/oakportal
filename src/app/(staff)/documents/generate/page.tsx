import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { maySendForSigning } from "@/server/generation/signing/may-send-for-signing";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { listWizardDrafts } from "@/server/generation/drafts/list-wizard-drafts";
import { findGenerationCompany } from "@/server/generation/find-generation-company";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { resolveInitialCompany } from "./_lib/resolve-initial-company";
import { GenerateWizard } from "./_components/GenerateWizard";

export const metadata: Metadata = { title: "Generate documents · Oakportal" };

// Choose the documents and companies, fill in and edit every document before it is made, and send them for signing or save them as drafts.
// Save & Exit keeps the wizard's choices; ?draft=<id> resumes one of the person's own drafts.
type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const query = await searchParams;
  const preselected = query.template;
  const draftParam = query.draft;
  const companyParam = typeof query.companyId === "string" && query.companyId !== "" ? query.companyId : null;
  const ctx = await requireCtx();
  const [sources, saved, canSend, transport, resume] = await Promise.all([
    listGenerationSources(ctx),
    listWizardDrafts(ctx),
    maySendForSigning(ctx),
    resolveMailTransport(ctx).catch(() => null),
    typeof draftParam === "string"
      ? getWizardDraft(ctx, draftParam).catch((err: unknown) => {
          if (err instanceof NotFoundError) return undefined;
          throw err;
        })
      : undefined,
  ]);
  // ?companyId= starts the batch with that company ticked (see resolveInitialCompany); a saved draft being resumed keeps its own companies.
  const { companies, initialCompanyId } = resume
    ? { companies: sources.companies, initialCompanyId: undefined }
    : await resolveInitialCompany(companyParam, sources.companies, (companyId) => findGenerationCompany(ctx, companyId));
  return (
    <GenerateWizard
      // By the address, not by the draft that was found: starting the batch deletes its draft, and the page has to go on showing how it goes.
      key={typeof draftParam === "string" ? draftParam : "new"}
      templates={sources.templates}
      presets={sources.presets}
      companies={companies}
      initialCompanyId={initialCompanyId}
      sessionScope={ctx.userId + ":" + ctx.workspaceId}
      userId={ctx.userId}
      canSend={canSend}
      mailOff={transport?.kind === "outbox"}
      initialTemplateId={typeof preselected === "string" ? preselected : undefined}
      savedDrafts={saved.drafts.map((draft) => ({ ...draft, updatedAt: draft.updatedAt.toISOString() }))}
      hasOlderDrafts={saved.older}
      resume={resume}
    />
  );
}
