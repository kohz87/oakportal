import { ButtonLink, Card, Pill } from "@/components/ui";
import type { PipelineHealth } from "@/server/pipelines/pipeline-health-math";
import { stageTypeLabel } from "../_lib/stage-type-labels";
import { PipelineStageChart } from "./PipelineStageChart";

export interface PipelineCardProps {
  id: string;
  name: string;
  liveVersion: number | null;
  liveStages: { id: string; name: string; actionType: string }[];
  health: PipelineHealth;
}

// One pipeline on the list: its live version, its stages and how long each stage takes.
export function PipelineCard({ id, name, liveVersion, liveStages, health }: PipelineCardProps) {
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
