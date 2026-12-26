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
import { SectionEditor } from "./_components/SectionEditor";
import { sectionValuesOf } from "./_lib/section-values-of";

export const metadata: Metadata = { title: "Edit section · Oakportal" };

// One section of the library. It opens on the unpublished draft when there is one; the preview, and documents, have the published wording.
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const section = await getPartial(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const [draft, users, sections, mayUpdate, previewHtml] = await Promise.all([
    getPartialDraft(ctx, id),
    listSectionUsers(ctx),
    listLibrarySections(ctx),
    hasPermission(ctx, "partials", "update"),
    partialPreviewHtml(ctx, isTiptapNode(section.contentJson) ? section.contentJson : EMPTY_TEMPLATE_DOC),
  ]);
  return (
    <SectionEditor
      id={id}
      title={section.displayName ?? section.name}
      loaded={sectionValuesOf(section, draft)}
      oldText={holdsWording(draft?.contentJson) ? null : oldSectionText(section)}
      hasDraft={draft !== null}
      version={section.version}
      draftSavedAt={draft ? draft.updatedAt.toISOString() : null}
      users={users.get(id) ?? { count: 0, templates: [], serviceCount: 0, services: [] }}
      sections={sections.filter((one) => one.id !== id).map(({ name, label, heading }) => ({ name, label, heading }))}
      canUpdate={mayUpdate && ctx.actor !== "agent"}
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
