import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readHistoryView } from "@/components/history/read-history-view";
import { RestoreBar } from "@/components/history/RestoreBar";
import { VersionHistory } from "@/components/history/VersionHistory";
import { Card, EmptyState, PageHead, StatusPill } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { documentVersionLabel } from "@/lib/live-doc/document-version-label";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { compareDocumentVersions } from "@/server/generation/versions/compare-document-versions";
import { listDocumentVersions } from "@/server/generation/versions/list-document-versions";
import { restoreBlockedReason } from "@/server/generation/versions/restore-blocked-reason";
import { restoreDocumentVersionAction } from "./actions/restore-document-version-action";

export const metadata: Metadata = { title: "Document history · Oakportal" };

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// A generated document's kept versions: compare any two, or put one back while it is a draft.
export default async function Page(props: PageProps) {
  const [{ id }, search] = await Promise.all([props.params, props.searchParams]);
  const ctx = await requireCtx();
  const doc = await getEditableDocument(ctx, { documentId: id }).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const kept = await listDocumentVersions(ctx, id);
  const newest = kept[0]?.number ?? 0;
  const baseHref = "/documents/generated/" + id + "/history";
  const view = readHistoryView(kept.map((row) => row.number), newest, search);
  const head = (
    <PageHead
      back={"/documents/generated/" + id}
      breadcrumb={<Link href="/documents/generated">Document generation</Link>}
      title={doc.title}
      subtitle="Every save is kept. Restoring adds a new version, so you can go back again."
      actions={<StatusPill status={doc.status} />}
    />
  );
  if (!view) {
    return (
      <>
        {head}
        <Card title="Versions">
          <EmptyState title="No earlier versions yet" description="The next save keeps this version and the new one." />
        </Card>
      </>
    );
  }
  const [compared, canRestore] = await Promise.all([
    compareDocumentVersions(ctx, id, view.selected, view.compared),
    ctx.actor !== "agent" && hasPermission(ctx, "generation", "update"),
  ]);
  const blocked =
    view.selected === newest
      ? "This is the current version."
      : (restoreBlockedReason(doc.status) ?? (compared.unreadable.includes(view.selected) ? "The Word file of this version can't be read now, so it can't be restored." : null));
  return (
    <>
      {head}
      <VersionHistory
        baseHref={baseHref}
        versions={kept.map((row) => ({
          number: row.number,
          what: row.renewed ?? documentVersionLabel(row.reason, row.restoredFrom),
          // The version from before history began was never signed; any other without a name is by someone who has left.
          who: row.savedByName ?? (row.reason === "before_history" ? null : "A former user"),
          at: row.createdAt,
        }))}
        current={newest}
        view={view}
        changes={compared.changes}
        rows={compared.rows}
        letter={compared.letter}
        notes={compared.word && compared.rows ? ["This is a Word file: only its words are compared, not its layout."] : []}
        restore={
          canRestore ? (
            <RestoreBar
              key={view.selected}
              action={restoreDocumentVersionAction}
              id={id}
              version={view.selected}
              seenVersion={newest}
              hint={blocked ?? "Version " + view.selected + " would come back as version " + (newest + 1) + "."}
              allowed={blocked === null}
            />
          ) : null
        }
      >
        <Card title="Nothing to compare">
          <EmptyState title="A Word file can't be read" description={"Missing, damaged or out of reach just now: version " + compared.unreadable.join(" and version ") + "."} />
        </Card>
      </VersionHistory>
    </>
  );
}
