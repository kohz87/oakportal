import { Card } from "@/components/ui";
import type { PipelineHealth } from "@/server/pipelines/pipeline-health-math";
import { PipelineStageChart } from "./PipelineStageChart";

// The "Where tasks pile up" card that sits beside a pipeline's card (mockup: one chart card per pipeline card). The
// subtitle names the pipeline, because several pipelines each get one.
export function PipelineChartCard({ name, health }: { name: string; health: PipelineHealth }) {
  return (
    <Card title="Where tasks pile up" subtitle={name + " · last 90 days, against each stage time limit"}>
      <PipelineStageChart stages={health.stages} />
    </Card>
  );
}
