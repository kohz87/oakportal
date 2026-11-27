import type { Metadata } from "next";
import Link from "next/link";
import { DeferredControl, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { GenerateWizard } from "./_components/GenerateWizard";

export const metadata: Metadata = { title: "Generate documents · Oakportal" };

// Four steps: choose templates, choose companies, fill in shared values, then review and generate.
type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const preselected = (await searchParams).template;
  const ctx = await requireCtx();
  const sources = await listGenerationSources(ctx);
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/documents/generated">Document generation</Link>}
        title="Generate documents"
        subtitle="Batch: pick documents, set them up once, check the data, then generate"
        actions={<DeferredControl label="Save draft" />}
      />
      <GenerateWizard
        templates={sources.templates}
        presets={sources.presets}
        companies={sources.companies}
        initialTemplateId={typeof preselected === "string" ? preselected : undefined}
      />
    </>
  );
}

