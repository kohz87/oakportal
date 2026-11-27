import { Card } from "@/components/ui";
import type { PipelineHealth } from "@/server/pipelines/pipeline-health-math";
import { PipelineStageChart } from "./PipelineStageChart";

// The "Where tasks pile up" card that sits beside a pipeline's card.
export function PipelineChartCard({ name, health }: { name: string; health: PipelineHealth }) {
  return (
    <Card title="Where tasks pile up" subtitle={name + " · last 90 days · " + health.overdueTasks + " overdue"}>
      <PipelineStageChart stages={health.stages} />
    </Card>
  );
}
