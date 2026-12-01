import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { listWizardDrafts } from "@/server/generation/drafts/list-wizard-drafts";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { GenerateWizard } from "./_components/GenerateWizard";

export const metadata: Metadata = { title: "Generate documents · Oakportal" };

// Four steps: choose templates, choose companies, fill in shared values, then review and generate.
// Save draft keeps the wizard's choices; ?draft=<id> resumes one of the person's own drafts.
type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const query = await searchParams;
  const preselected = query.template;
  const draftParam = query.draft;
  const ctx = await requireCtx();
  const [sources, drafts, resume] = await Promise.all([
    listGenerationSources(ctx),
    listWizardDrafts(ctx),
    typeof draftParam === "string"
      ? getWizardDraft(ctx, draftParam).catch((err: unknown) => {
          if (err instanceof NotFoundError) return undefined;
          throw err;
        })
      : undefined,
  ]);
  return (
    <GenerateWizard
      key={resume?.id ?? "new"}
      templates={sources.templates}
      presets={sources.presets}
      companies={sources.companies}
      sessionScope={ctx.userId + ":" + ctx.workspaceId}
      initialTemplateId={typeof preselected === "string" ? preselected : undefined}
      savedDrafts={drafts.map((draft) => ({ ...draft, updatedAt: draft.updatedAt.toISOString() }))}
      resume={resume}
    />
  );
}
