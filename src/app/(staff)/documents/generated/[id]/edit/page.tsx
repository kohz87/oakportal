import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ButtonLink, PageHead, StatusPill } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { draftWorkflowHref } from "@/lib/links/draft-workflow-href";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { ReadOnlyNotice } from "../_components/ReadOnlyNotice";

export const metadata: Metadata = { title: "Edit document · Oakportal" };

// The address a draft was edited at: it leads to the last step of Generate documents, where a draft is edited now. Other statuses are read-only and say how to get back to a draft.
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  let doc;
  try {
    doc = await getEditableDocument(ctx, { documentId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  if (doc.status === "DRAFT") redirect((await hasPermission(ctx, "generation", "update")) ? draftWorkflowHref(id) : "/documents/generated/" + id);
  return (
    <>
      <PageHead
        back={"/documents/generated/" + doc.id}
        breadcrumb={<Link href={"/documents/generated/" + doc.id}>{doc.title}</Link>}
        title="Edit document"
        subtitle={doc.title}
        actions={
          <>
            <StatusPill status={doc.status} />
            <ButtonLink href={"/documents/generated/" + doc.id + "/history"}>History</ButtonLink>
          </>
        }
      />
      <ReadOnlyNotice documentId={doc.id} status={doc.status} signed={doc.signed} />
    </>
  );
}
