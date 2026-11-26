import { ButtonLink, Card, Pill } from "@/components/ui";
import type { PipelineHealth } from "@/server/pipelines/pipeline-health-math";
import { archivePipelineAction } from "../actions/archive-pipeline-action";
import { duplicatePipelineAction } from "../actions/duplicate-pipeline-action";
import { stageTypeLabel } from "../_lib/stage-type-labels";
import { PipelineActionButton } from "./PipelineActionButton";
import { PipelineStageChart } from "./PipelineStageChart";

export interface PipelineCardProps {
  id: string;
  name: string;
  liveVersion: number | null;
  liveStages: { id: string; name: string; actionType: string }[];
  health: PipelineHealth;
  // Duplicate needs pipelines:create, Archive needs pipelines:update; the buttons show only when allowed.
  canCreate?: boolean;
  canUpdate?: boolean;
}

// One pipeline on the list: its live version, its stages and how long each stage takes.
export function PipelineCard({ id, name, liveVersion, liveStages, health, canCreate = false, canUpdate = false }: PipelineCardProps) {
  const live = liveVersion !== null;
  const subtitle = live
    ? "Version " + liveVersion + " live · " + health.openTasks + " open tasks"
    : "Not published yet";
  return (
    <Card
      title={name}
      subtitle={subtitle}
      actions={
        <>
          <Pill tone={live ? "green" : "grey"}>{live ? "Live" : "Draft"}</Pill>
          {canCreate ? <PipelineActionButton action={duplicatePipelineAction} pipelineId={id} label="Duplicate" /> : null}
          {canUpdate ? <PipelineActionButton action={archivePipelineAction} pipelineId={id} label="Archive" /> : null}
          <ButtonLink href={"/pipelines/" + id}>Open</ButtonLink>
        </>
      }
    >
      <div className="list">
        {liveStages.map((stage, index) => (
          <div key={stage.id} className="li">
            <span className="a">
              <b>
                {index + 1}. {stage.name}
              </b>
              <span>{stageTypeLabel(stage.actionType)}</span>
            </span>
          </div>
        ))}
      </div>
      <PipelineStageChart stages={health.stages} overdue={health.overdueTasks} />
    </Card>
  );
}
