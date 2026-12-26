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
import { listSectionServices } from "@/server/templates/word-section/list-section-services";
import { readWordSectionState } from "@/server/templates/word-section/read-word-section-state";
import { hasPermission } from "@/lib/permissions/has-permission";
import { ConvertSectionButton } from "../../_components/ConvertSectionButton";
import { sectionReachText } from "./_lib/section-reach-text";
import { WordSectionCard } from "./_components/WordSectionCard";
import { PartialDraftRow } from "./_components/PartialDraftRow";
import { EditorButtons } from "./_components/EditorButtons";
import { PartialEditor } from "./_components/PartialEditor";

export const metadata: Metadata = { title: "Edit section · Oakportal" };

// One section: its editor, a preview, where it is used and its versions. One that is still a Word file shows the wording of the file with Convert, or why it can't be converted above an editor to write it again.
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const partial = await getPartial(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const [draft, word, services, canUpdate] = await Promise.all([getPartialDraft(ctx, id), readWordSectionState(ctx, partial), listSectionServices(ctx, id), hasPermission(ctx, "partials", "update")]);
  const problem = word && "problem" in word ? word.problem : null;
  const readable = word && !("problem" in word) ? word : null;
  // The editor opens on the unpublished draft when there is one; the preview and generation use the published wording.
  const shown: unknown = readable ? readable.contentJson : partial.contentJson;
  const doc = isTiptapNode(shown) ? shown : EMPTY_TEMPLATE_DOC;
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
  const convert =
    readable && canUpdate && ctx.actor !== "agent" ? (
      <ConvertSectionButton section={{ id, name: label, version: partial.version }} changes={readable.changes} reach={sectionReachText(usedIn.length, services)} />
    ) : null;
  const preview = (
    <Card title="Preview" subtitle={draft ? "Published version " + partial.version + ", filled in with the first company" : "Filled in with the first company in the workspace"}>
      {previewHtml === null ? (
        <EmptyState title="No company yet" description="Add a company to see the wording filled in." />
      ) : (
        <div className="pdf tpl-preview" dangerouslySetInnerHTML={{ __html: previewHtml }} />
      )}
    </Card>
  );
  const cards = (
    <>
      <Card title="Used in">
        {usedIn.length + services.length === 0 ? (
          <EmptyState title="Not used yet" description="Insert the reference into a template to use it." />
        ) : (
          <div className="list">
            {usedIn.map((template) => (
              <ListRow key={template.id} title={template.name} subtitle="Document template" href={"/setup/templates/" + template.id} />
            ))}
            {services.map((service, index) => (
              <ListRow key={"service" + index} title={service} subtitle="Scope of work of this service" href="/setup/catalog" />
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
    </>
  );
  return (
    <>
      <PageHead
        back="/setup/partials"
        breadcrumb={
          <>
            <Link href="/setup/partials">Sections</Link> / {label}
          </>
        }
        title={label}
        actions={
          <>
            {word ? <Pill tone="amber">Word file</Pill> : null}
            {draft ? <Pill tone="grey">Draft</Pill> : null}
            {readable && !draft ? convert : <EditorButtons version={partial.version + 1} />}
          </>
        }
        subtitle={"Reference {{> " + partial.name + "}} · used in " + usedIn.length + (usedIn.length === 1 ? " template" : " templates")}
      />
      {problem !== null ? (
        <Card title="This section is still a Word file from Oakcloud" subtitle={problem}>
          <p className="foot-note">Write the wording again below to use it in Oakportal. The Word version stays in the history.</p>
        </Card>
      ) : null}
      {readable && draft ? (
        <Card title="This section is still a Word file from Oakcloud" subtitle="Convert it to publish the wording of the file. The draft below stays." actions={convert} />
      ) : null}
      <div className="row">
        {readable && !draft ? (
          <>
            <WordSectionCard html={previewHtml ?? readable.content} />
            <div className="side-col">{cards}</div>
          </>
        ) : (
          <PartialEditor
            key={readable ? "word" : "own"}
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
            {preview}
            {cards}
          </PartialEditor>
        )}
      </div>
    </>
  );
}
