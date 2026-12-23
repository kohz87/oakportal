import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readHistoryView } from "@/components/history/read-history-view";
import { RestoreBar } from "@/components/history/RestoreBar";
import { VersionHistory } from "@/components/history/VersionHistory";
import { Card, EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { diffHtml } from "@/lib/diff/diff-html";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { templateChanges } from "@/lib/templates/versions/template-changes";
import { getTemplate } from "@/server/templates/get-template";
import { findChangedClauses } from "@/server/templates/versions/find-changed-clauses";
import { getTemplateVersion } from "@/server/templates/versions/get-template-version";
import { listTemplateVersions } from "@/server/templates/versions/list-template-versions";
import { clauseNotes } from "../../../_lib/clause-notes";
import { templateHistoryVersions } from "../../../_lib/template-history-versions";
import { WordVersionFiles } from "./_components/WordVersionFiles";
import { restoreTemplateVersionAction } from "./actions/restore-template-version-action";

export const metadata: Metadata = { title: "Template history · Oakportal" };

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// A template's kept versions: compare any two, or put one back.
export default async function Page(props: PageProps) {
  const [{ id }, search] = await Promise.all([props.params, props.searchParams]);
  const ctx = await requireCtx();
  const template = await getTemplate(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const kept = await listTemplateVersions(ctx, id);
  const baseHref = "/setup/templates/" + id + "/history";
  const view = readHistoryView(kept.map((row) => row.version), template.version, search);
  const head = (
    <PageHead
      back={"/setup/templates/" + id}
      breadcrumb={<Link href="/setup/templates">Document templates</Link>}
      title={template.name}
      subtitle="Every save is kept. Restoring adds a new version, so you can go back again."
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
  const [selected, compared, canRestore] = await Promise.all([
    getTemplateVersion(ctx, id, view.selected),
    getTemplateVersion(ctx, id, view.compared),
    ctx.actor !== "agent" && hasPermission(ctx, "templates", "update"),
  ]);
  const [older, newer] = selected.version <= compared.version ? [selected, compared] : [compared, selected];
  const word = isOakDocTemplate(older.contentJson) || isOakDocTemplate(newer.contentJson);
  const isCurrent = selected.version === template.version;
  return (
    <>
      {head}
      <VersionHistory
        baseHref={baseHref}
        versions={templateHistoryVersions(kept)}
        current={template.version}
        view={view}
        changes={templateChanges(older, newer)}
        rows={word ? null : diffHtml(older.content, newer.content)}
        letter={pageLetterOf(newer.contentJson)}
        notes={clauseNotes(await findChangedClauses(ctx, selected.clauseVersions), selected.version)}
        restore={
          canRestore ? (
            <RestoreBar
              key={selected.version}
              action={restoreTemplateVersionAction}
              id={id}
              version={selected.version}
              seenVersion={template.version}
              hint={isCurrent ? "This is the current version." : "Version " + selected.version + " would come back as version " + (template.version + 1) + ". Documents already made don't change."}
              allowed={!isCurrent}
            />
          ) : null
        }
      >
        <WordVersionFiles templateId={id} versions={older.version === newer.version ? [newer] : [newer, older]} />
      </VersionHistory>
    </>
  );
}
