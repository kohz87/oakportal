import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Card, EmptyState, ListRow, PageHead, Pill } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { formatDateTime } from "@/lib/time/format";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { getPartialDraft } from "@/server/templates/get-partial-draft";
import { getPartial } from "@/server/templates/get-partial";
import { listPartials } from "@/server/templates/list-partials";
import { partialPreviewHtml } from "@/server/templates/partial-preview-html";
import { templatesUsingPartial } from "@/server/templates/templates-using-partial";
import { PartialDraftRow } from "./_components/PartialDraftRow";
import { PartialSaveButton } from "./_components/PartialSaveButton";
import { PartialEditor } from "./_components/PartialEditor";

export const metadata: Metadata = { title: "Edit partial · Oakportal" };

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const partial = await getPartial(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const draft = await getPartialDraft(ctx, id);
  // The editor opens on the unpublished draft when there is one; the preview and generation use the published wording.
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
  const editing = draft ?? partial;
  return (
    <>
      <PageHead
        back="/setup/partials"
        breadcrumb={
          <>
            <Link href="/setup/partials">Partials</Link> / {label}
          </>
        }
        title={label}
        actions={
          <>
            {draft ? <Pill tone="grey">Draft</Pill> : null}
            <PartialSaveButton intent="draft">Save draft</PartialSaveButton>
            <PartialSaveButton intent="publish" primary>
              {"Publish version " + (partial.version + 1)}
            </PartialSaveButton>
          </>
        }
        subtitle={"Reference {{> " + partial.name + "}} · used in " + usedIn.length + (usedIn.length === 1 ? " template" : " templates")}
      />
      <div className="row">
        <PartialEditor
          hasDraft={draft !== null}
          version={partial.version}
          draftSavedAt={draft ? draft.updatedAt.toISOString() : null}
          partials={insertable}
          usedIn={usedIn}
          partial={{
            id: partial.id,
            name: editing.name,
            displayName: editing.displayName,
            description: editing.description,
            category: editing.category,
            contentJson: editing.contentJson,
          }}
        >
          <Card title="Preview" subtitle={draft ? "Published version " + partial.version + ", filled in with the first company" : "Filled in with the first company in the workspace"}>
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
                  <ListRow key={template.id} title={template.name} subtitle="Document template" href={"/setup/templates/" + template.id} />
                ))}
              </div>
            )}
          </Card>
          <Card title="Versions" actions={<ButtonLink size="sm" href={"/setup/partials/" + partial.id + "/history"}>History</ButtonLink>}>
            <div className="list">
              <ListRow
                title={"Version " + partial.version}
                subtitle={"Published " + formatDateTime(partial.updatedAt)}
                right={<Pill tone="green">Live</Pill>}
              />
              {draft ? <PartialDraftRow partialId={partial.id} updatedAt={draft.updatedAt} /> : null}
            </div>
          </Card>
        </PartialEditor>
      </div>
    </>
  );
}
