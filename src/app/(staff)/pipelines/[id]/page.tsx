import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getPipeline } from "@/server/pipelines/get-pipeline";
import { FormActionButton } from "../../_shared/FormActionButton";
import { openDraftAction } from "../actions/open-draft-action";
import { publishPipelineAction } from "../actions/publish-pipeline-action";
import { StageDialog } from "./_components/StageDialog";
import { DraftStageList } from "./_components/DraftStageList";
import { VersionHistory } from "./_components/VersionHistory";
import { toDraftRows } from "./_lib/to-draft-rows";

export const metadata: Metadata = { title: "Pipeline · Oakportal" };

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  const ctx = await requireCtx();
  let pipeline: Awaited<ReturnType<typeof getPipeline>>;
  try {
    pipeline = await getPipeline(ctx, { pipelineId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const draft = pipeline.versions.find((version) => version.isDraft) ?? null;
  const published = pipeline.versions.filter((version) => !version.isDraft);
  const liveNumber = published[0]?.version ?? null;
  const rows = draft ? toDraftRows(draft.stages) : [];
  let subtitle = "No versions yet";
  if (draft) subtitle = "Version " + draft.version + " draft" + (liveNumber === null ? " · not published yet" : " · version " + liveNumber + " is live");
  else if (liveNumber !== null) subtitle = "Version " + liveNumber + " is live";
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/pipelines">Pipelines</Link>}
        title={pipeline.name}
        subtitle={subtitle}
        actions={
          draft ? (
            <FormActionButton
              label={"Publish version " + draft.version}
              action={publishPipelineAction}
              fields={{ versionId: draft.id }}
              variant="primary"
            />
          ) : (
            <FormActionButton label="Open a new draft" action={openDraftAction} fields={{ pipelineId: pipeline.id }} icon="plus" />
          )
        }
      />
      <div className="row">
        {draft ? (
          <Card
            title={"Version " + draft.version + " draft"}
            subtitle={rows.length + " stages · edit, reorder, then publish"}
            actions={<StageDialog versionId={draft.id} options={[]} label="Add a stage" />}
            className="grow"
          >
            <DraftStageList versionId={draft.id} rows={rows} />
          </Card>
        ) : (
          <Card title="No draft open" subtitle="Published versions stay as they are" className="grow">
            <EmptyState title="Open a draft to change stages" description="A new draft starts as a copy of the latest published version." />
          </Card>
        )}
        <aside className="side-col">
          <Card title="Published versions" subtitle={published.length + " published · read only"}>
            <VersionHistory versions={published} />
          </Card>
        </aside>
      </div>
    </>
  );
}
