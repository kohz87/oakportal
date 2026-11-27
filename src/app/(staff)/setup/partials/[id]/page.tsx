import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card, DeferredControl, EmptyState, ListRow, PageHead, Pill } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { formatDateTime } from "@/lib/time/format";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { getPartial } from "@/server/templates/get-partial";
import { listPartials } from "@/server/templates/list-partials";
import { partialPreviewHtml } from "@/server/templates/partial-preview-html";
import { templatesUsingPartial } from "@/server/templates/templates-using-partial";
import { PartialEditor } from "./_components/PartialEditor";

export const metadata: Metadata = { title: "Edit partial · Oakportal" };

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const partial = await getPartial(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const doc = isTiptapNode(partial.contentJson) ? partial.contentJson : EMPTY_TEMPLATE_DOC;
  const [usedIn, previewHtml, others] = await Promise.all([
    templatesUsingPartial(ctx, partial.name),
    partialPreviewHtml(ctx, doc),
    listPartials(ctx),
  ]);
  const insertable = others
    .filter((other) => other.id !== partial.id)
    .map((other) => ({ name: other.name, label: other.displayName ?? other.name }));
  const label = partial.displayName ?? partial.name;
  return (
    <>
      <PageHead
        breadcrumb={
          <>
            <Link href="/setup/partials">Partials</Link> / {label}
          </>
        }
        title={label}
        actions={
          <>
            <DeferredControl label="Save draft" />
            <Button type="submit" form="partial-form" variant="primary">
              {"Publish version " + (partial.version + 1)}
            </Button>
          </>
        }
        subtitle={"Reference {{> " + partial.name + "}} · used in " + usedIn.length + (usedIn.length === 1 ? " template" : " templates")}
      />
      <div className="row">
        <section className="card grow tpl-partial-card">
          <PartialEditor
            partials={insertable}
            partial={{
              id: partial.id,
              name: partial.name,
              displayName: partial.displayName,
              description: partial.description,
              category: partial.category,
              contentJson: partial.contentJson,
            }}
          />
        </section>
        <div className="side-col">
          <Card title="Preview" subtitle="Filled in with the first company in the workspace">
            {previewHtml === null ? (
              <EmptyState title="No company yet" description="Add a company to see the wording filled in." />
            ) : (
              <div className="pdf tpl-preview" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            )}
          </Card>
          <Card title="Used in">
            {usedIn.length === 0 ? (
              <EmptyState title="Not used yet" description="Insert the reference into a template to use it." />
            ) : (
              <div className="list">
                {usedIn.map((template) => (
                  <Link key={template.id} className="li" href={"/setup/templates/" + template.id}>
                    <span className="a">
                      <b>{template.name}</b>
                      <span>Document template</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
          <Card title="Versions">
            <div className="list">
              <ListRow
                title={"Version " + partial.version}
                subtitle={"Published " + formatDateTime(partial.updatedAt)}
                right={<Pill tone="green">Live</Pill>}
              />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
