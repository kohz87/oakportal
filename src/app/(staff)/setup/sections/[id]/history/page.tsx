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
import { partialChanges } from "@/lib/templates/versions/partial-changes";
import { getPartial } from "@/server/templates/get-partial";
import { listSectionUsers } from "@/server/templates/library/list-section-users";
import { findChangedClauses } from "@/server/templates/versions/find-changed-clauses";
import { readVersionWording } from "@/server/templates/word-section/read-version-wording";
import { getPartialVersion } from "@/server/templates/versions/get-partial-version";
import { listPartialVersions } from "@/server/templates/versions/list-partial-versions";
import { partialRestoreProblem } from "@/server/templates/versions/partial-restore-problem";
import { clauseNotes } from "../../../_lib/clause-notes";
import { templateHistoryVersions } from "../../../_lib/template-history-versions";
import { sectionUsersText } from "../../_lib/section-users-text";
import { restoreSectionVersionAction } from "./actions/restore-section-version-action";

export const metadata: Metadata = { title: "Section history · Oakportal" };

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// The published versions of a section of the library: compare any two, or publish one again.
export default async function Page(props: PageProps) {
  const [{ id }, search] = await Promise.all([props.params, props.searchParams]);
  const ctx = await requireCtx();
  const partial = await getPartial(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const kept = await listPartialVersions(ctx, id);
  const view = readHistoryView(kept.map((row) => row.version), partial.version, search);
  const head = (
    <PageHead
      back={"/setup/sections/" + id}
      breadcrumb={<Link href="/setup/sections">Sections</Link>}
      title={partial.displayName ?? partial.name}
      subtitle="Every published version is kept. Restoring adds a new version, so you can go back again."
    />
  );
  if (!view) {
    return (
      <>
        {head}
        <Card title="Versions">
          <EmptyState title="No earlier versions yet" description="The next publish keeps this version and the new one." />
        </Card>
      </>
    );
  }
  const [selected, compared, canRestore, usage] = await Promise.all([
    getPartialVersion(ctx, id, view.selected),
    getPartialVersion(ctx, id, view.compared),
    ctx.actor !== "agent" && hasPermission(ctx, "partials", "update"),
    listSectionUsers(ctx),
  ]);
  const [older, newer] = selected.version <= compared.version ? [selected, compared] : [compared, selected];
  const [olderText, newerText] = await Promise.all([readVersionWording(older), readVersionWording(newer)]);
  const isCurrent = selected.version === partial.version;
  const problem = isCurrent ? "This is the current version." : await partialRestoreProblem(selected);
  const users = usage.get(id);
  const reach = users ? "It is used in " + sectionUsersText(users) + ", which will have those words. Documents already made never change." : "No template uses this section yet.";
  return (
    <>
      {head}
      <VersionHistory
        baseHref={"/setup/sections/" + id + "/history"}
        versions={templateHistoryVersions(kept)}
        current={partial.version}
        view={view}
        changes={partialChanges(older, newer)}
        rows={diffHtml(olderText, newerText)}
        notes={clauseNotes(await findChangedClauses(ctx, selected.clauseVersions), selected.version)}
        restore={
          canRestore ? (
            <RestoreBar
              key={selected.version}
              action={restoreSectionVersionAction}
              id={id}
              version={selected.version}
              seenVersion={partial.version}
              hint={problem ?? "Version " + selected.version + " would come back as version " + (partial.version + 1) + ". " + reach}
              allowed={problem === null}
            />
          ) : null
        }
      />
    </>
  );
}
