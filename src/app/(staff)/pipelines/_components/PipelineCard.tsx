import { Card, Pill } from "@/components/ui";
import { PipelineCardMenu } from "./PipelineCardMenu";

export interface PipelineCardProps {
  id: string;
  name: string;
  liveVersion: number | null;
  liveStages: { id: string; name: string; actionType: string }[];
  openTasks: number;
  /** Shown when another pipeline has the same name, so copies can be told apart. */
  createdOn?: string | null;
  // Duplicate needs pipelines:create, Archive needs pipelines:update; the menu items show only when allowed.
  canCreate?: boolean;
  canUpdate?: boolean;
}

// One pipeline on the list: its live version and stages (mockup: "n. Stage", Published, a green Live pill). Open,
// Duplicate and Archive sit in the card's "..." menu.
export function PipelineCard({ id, name, liveVersion, liveStages, openTasks, createdOn = null, canCreate = false, canUpdate = false }: PipelineCardProps) {
  const live = liveVersion !== null;
  const subtitle = live ? "Version " + liveVersion + " · live on " + openTasks + (openTasks === 1 ? " task" : " tasks") : "Not published yet";
  const withDate = createdOn ? subtitle + " · created " + createdOn : subtitle;
  return (
    <Card
      className="pipe-card"
      title={name}
      subtitle={withDate}
      actions={
        <span className="acts">
          <Pill tone={live ? "green" : "grey"}>{live ? "Live" : "Draft"}</Pill>
          <PipelineCardMenu id={id} name={name} canCreate={canCreate} canUpdate={canUpdate} />
        </span>
      }
    >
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
    </Card>
  );
}
