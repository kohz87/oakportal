import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Icon, PageHead } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { WORD_TEMPLATE_EDIT_REFUSAL, WORD_TEMPLATE_HINT, WORD_TEMPLATE_LABEL } from "@/lib/templates/word-template-notes";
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
  const word = isOakDocTemplate(template.contentJson);
  const partials = word ? [] : await listPartials(ctx);
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/setup/templates">Document templates</Link>}
        title={template.name}
        subtitle={word ? WORD_TEMPLATE_LABEL + "." : "Fields such as {{company.name}} fill in from the company record."}
        actions={
          word ? undefined : (
            // A plain link on purpose: the preview builds a PDF in Chromium, so it must never be prefetched.
            <a href={"/setup/templates/" + template.id + "/preview"} target="_blank" rel="noopener" className={buttonClasses({})}>
              <Icon name="eye" size={16} />
              Preview PDF
            </a>
          )
        }
      />
      {word ? (
        <div className="li boxed">
          <span className="a">
            <b>{WORD_TEMPLATE_EDIT_REFUSAL}</b>
            <span>{WORD_TEMPLATE_HINT}</span>
          </span>
          <ButtonLink href="/setup/templates" size="sm">
            Back to templates
          </ButtonLink>
        </div>
      ) : (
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
      )}
    </>
  );
}
