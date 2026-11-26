import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, PageHead } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getTemplate } from "@/server/templates/get-template";
import { listPartials } from "@/server/templates/list-partials";
import { TemplateEditor } from "./_components/TemplateEditor";

export const metadata: Metadata = { title: "Edit template · Oakportal" };

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const template = await getTemplate(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const partials = await listPartials(ctx);
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/setup/templates">Document templates</Link>}
        title={template.name}
        subtitle="Word template. Fields such as {{company.name}} fill in from the company record."
        actions={
          // A plain link on purpose: the preview builds a PDF in Chromium, so it must never be prefetched.
          <a href={"/setup/templates/" + template.id + "/preview"} target="_blank" rel="noopener" className={buttonClasses({})}>
            <Icon name="eye" size={16} />
            Preview PDF
          </a>
        }
      />
      <TemplateEditor
        template={{
          id: template.id,
          name: template.name,
          description: template.description,
          category: template.category,
          pageSize: template.pageSize,
          contentJson: template.contentJson,
        }}
        partials={partials.map((partial) => ({ name: partial.name, label: partial.displayName ?? partial.name }))}
      />
    </>
  );
}
