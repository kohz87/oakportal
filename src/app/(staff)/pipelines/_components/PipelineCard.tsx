import { ButtonLink, Card, Pill } from "@/components/ui";
import { archivePipelineAction } from "../actions/archive-pipeline-action";
import { duplicatePipelineAction } from "../actions/duplicate-pipeline-action";
import { PipelineActionButton } from "./PipelineActionButton";

export interface PipelineCardProps {
  id: string;
  name: string;
  liveVersion: number | null;
  liveStages: { id: string; name: string; actionType: string }[];
  openTasks: number;
  // Duplicate needs pipelines:create, Archive needs pipelines:update; the buttons show only when allowed.
  canCreate?: boolean;
  canUpdate?: boolean;
}

// One pipeline on the list: its live version and stages (mockup: "n. Stage", Published, a green Live pill). The buttons
// sit together under the stages so they never spread across the header.
export function PipelineCard({ id, name, liveVersion, liveStages, openTasks, canCreate = false, canUpdate = false }: PipelineCardProps) {
  const live = liveVersion !== null;
  const subtitle = live ? "Version " + liveVersion + " · live on " + openTasks + " tasks" : "Not published yet";
  return (
    <Card title={name} subtitle={subtitle} actions={<Pill tone={live ? "green" : "grey"}>{live ? "Live" : "Draft"}</Pill>}>
      <div className="list">
        {liveStages.map((stage, index) => (
          <div key={stage.id} className="li">
            <span className="a">
              <b>
                {index + 1}. {stage.name}
              </b>
              <span>Published</span>
            </span>
          </div>
        ))}
      </div>
      <div className="acts">
        <ButtonLink size="sm" href={"/pipelines/" + id}>
          Open
        </ButtonLink>
        {canCreate ? <PipelineActionButton action={duplicatePipelineAction} pipelineId={id} label="Duplicate" /> : null}
        {canUpdate ? <PipelineActionButton action={archivePipelineAction} pipelineId={id} label="Archive" /> : null}
      </div>
    </Card>
  );
}
