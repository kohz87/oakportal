import { Card, EmptyState } from "@/components/ui";
import type { getPipeline } from "@/server/pipelines/get-pipeline";
import { FormActionButton } from "../../_shared/FormActionButton";
import { openDraftAction } from "../actions/open-draft-action";
import { PublishVersionButton } from "./PublishVersionButton";
import { DraftStageList } from "../[id]/_components/DraftStageList";
import { toDraftRows } from "../[id]/_lib/to-draft-rows";
import { stageCountText } from "../_lib/stage-count-text";
import { AddStageChips } from "./AddStageChips";

export interface PipelineBuilderProps {
  pipeline: Awaited<ReturnType<typeof getPipeline>>;
}

// The pipeline builder on the list page (mockup): the draft's stages with Publish on the left, "Add a stage" chips on the right.
export function PipelineBuilder({ pipeline }: PipelineBuilderProps) {
  const draft = pipeline.versions.find((version) => version.isDraft) ?? null;
  const rows = draft ? toDraftRows(draft.stages) : [];
  return (
    <div className="row">
      {draft ? (
        <Card
          title={pipeline.name + " · version " + draft.version + " draft"}
          subtitle={stageCountText(rows.length) + " · edit, reorder, then publish"}
          actions={<PublishVersionButton versionId={draft.id} version={draft.version} stageCount={rows.length} />}
          className="grow"
        >
          <DraftStageList versionId={draft.id} rows={rows} />
        </Card>
      ) : (
        <Card title={pipeline.name + " · no draft open"} subtitle="Published versions never change" className="grow">
          <EmptyState title="Open a draft to change stages" description="A new draft starts as a copy of the latest published version." />
          <div className="acts">
            <FormActionButton label="Open a new draft" doneText="Draft opened" action={openDraftAction} fields={{ pipelineId: pipeline.id }} icon="plus" />
          </div>
        </Card>
      )}
      <aside className="side-col">
        <Card title="Add a stage" subtitle={draft ? "Click to add it to the end" : "Open a draft first, then add stages"}>
          <AddStageChips pipelineId={pipeline.id} hasDraft={draft !== null} />
          <span className="foot-note">Agent steps start a Score job and wait for its report (after launch).</span>
        </Card>
      </aside>
    </div>
  );
}
