import { Card, EmptyState } from "@/components/ui";
import type { getPipeline } from "@/server/pipelines/get-pipeline";
import { FormActionButton } from "../../_shared/FormActionButton";
import { openDraftAction } from "../actions/open-draft-action";
import { publishPipelineAction } from "../actions/publish-pipeline-action";
import { DraftStageList } from "../[id]/_components/DraftStageList";
import { toDraftRows } from "../[id]/_lib/to-draft-rows";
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
          subtitle={rows.length + " stages · edit, reorder, then publish"}
          actions={<FormActionButton label={"Publish version " + draft.version} action={publishPipelineAction} fields={{ versionId: draft.id }} variant="primary" />}
          className="grow"
        >
          <DraftStageList versionId={draft.id} rows={rows} />
        </Card>
      ) : (
        <Card title={pipeline.name + " · no draft open"} subtitle="Published versions never change" className="grow">
          <EmptyState title="Open a draft to change stages" description="A new draft starts as a copy of the latest published version." />
          <div className="acts">
            <FormActionButton label="Open a new draft" action={openDraftAction} fields={{ pipelineId: pipeline.id }} icon="plus" />
          </div>
        </Card>
      )}
      <aside className="side-col">
        <Card title="Add a stage" subtitle="Click to add it to the end">
          <AddStageChips pipelineId={pipeline.id} />
          <span className="foot-note">Set the time limit of each stage with Edit. The chart above turns red when the average is over it.</span>
        </Card>
      </aside>
    </div>
  );
}
