import { Card } from "@/components/ui";
import type { PipelineHealth } from "@/server/pipelines/pipeline-health-math";
import { PipelineStageChart } from "./PipelineStageChart";

// The "Where tasks pile up" card that sits beside a pipeline's card.
export function PipelineChartCard({ health }: { health: PipelineHealth }) {
  return (
    <Card title="Where tasks pile up" subtitle="Last 90 days, against each stage time limit">
      <PipelineStageChart stages={health.stages} />
    </Card>
  );
}
