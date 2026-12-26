import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { holdsWording } from "@/lib/templates/library/holds-wording";
import { oldSectionText } from "@/lib/templates/library/old-section-text";
import { getPartial } from "@/server/templates/get-partial";
import { getPartialDraft } from "@/server/templates/get-partial-draft";
import { listLibrarySections } from "@/server/templates/library/list-library-sections";
import { listSectionUsers } from "@/server/templates/library/list-section-users";
import { partialPreviewHtml } from "@/server/templates/partial-preview-html";
import { readWordSectionState } from "@/server/templates/word-section/read-word-section-state";
import { ConvertSectionButton } from "../../_components/ConvertSectionButton";
import { SectionEditor } from "./_components/SectionEditor";
import { WordSectionView } from "./_components/WordSectionView";
import { sectionReachText } from "./_lib/section-reach-text";
import { sectionValuesOf } from "./_lib/section-values-of";

export const metadata: Metadata = { title: "Edit section · Oakportal" };

// One section of the library. It opens on the unpublished draft when there is one; the preview, and documents, have the published wording.
// One that is still a Word file shows the wording of the file with Convert, or why it can't be converted above an editor to write it again; when the file only can't be read just now there is
// no such editor. A person who may only look sees what is published.
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const section = await getPartial(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const word = await readWordSectionState(ctx, section);
  const readable = word && !("problem" in word) ? word : null;
  const published: unknown = readable ? readable.contentJson : section.contentJson;
  const [kept, allUsers, sections, mayUpdate, mayDelete, previewHtml] = await Promise.all([
    getPartialDraft(ctx, id),
    listSectionUsers(ctx),
    listLibrarySections(ctx),
    hasPermission(ctx, "partials", "update"),
    hasPermission(ctx, "partials", "delete"),
    partialPreviewHtml(ctx, isTiptapNode(published) ? published : EMPTY_TEMPLATE_DOC),
  ]);
  const title = section.displayName ?? section.name;
  const users = allUsers.get(id) ?? { count: 0, templates: [], serviceCount: 0, services: [] };
  const canUpdate = mayUpdate && ctx.actor !== "agent";
  const draft = canUpdate ? kept : null;
  const canDelete = mayDelete && ctx.actor !== "agent";
  const convert = readable && canUpdate ? <ConvertSectionButton section={{ id, name: title, version: section.version }} changes={readable.changes} reach={sectionReachText(users)} /> : null;
  const tryAgain = word !== null && "problem" in word && word.tryAgain === true;
  if (word && !draft && (readable || tryAgain || !canUpdate)) {
    return (
      <WordSectionView
        id={id}
        title={title}
        version={section.version}
        loaded={sectionValuesOf(section, null)}
        html={readable ? (previewHtml ?? readable.content) : null}
        problem={"problem" in word ? word.problem : undefined}
        users={users}
        convert={convert}
        canDelete={canDelete}
      />
    );
  }
  return (
    <SectionEditor
      // Converted while a draft is open: the page starts anew, so that the draft carries the version it now stands beside.
      key={readable ? "word" : "own"}
      id={id}
      title={title}
      loaded={sectionValuesOf(section, draft)}
      oldText={holdsWording(draft?.contentJson) ? null : oldSectionText(section)}
      word={word && { problem: "problem" in word ? word.problem : null, tryAgain, convert }}
      hasDraft={draft !== null}
      version={section.version}
      draftSavedAt={draft ? draft.updatedAt.toISOString() : null}
      users={users}
      sections={sections.filter((one) => one.id !== id && !one.stop).map(({ name, label, heading }) => ({ name, label, heading }))}
      canUpdate={canUpdate}
      canDelete={canDelete}
      preview={
        previewHtml === null ? (
          <EmptyState title="No company yet" description="Add a company to see the wording filled in." />
        ) : (
          <>
            <p className="mut">{(draft ? "Published version " + section.version + ", filled in" : "Filled in") + " with the first company in the workspace."}</p>
            <div className="pdf tpl-preview" dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </>
        )
      }
    />
  );
}
