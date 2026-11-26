import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { getPipeline } from "@/server/pipelines/get-pipeline";
import { getPipelineHealth } from "@/server/pipelines/get-pipeline-health";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { NewPipelineButton } from "./_components/NewPipelineButton";
import { PipelineCard } from "./_components/PipelineCard";

export const metadata: Metadata = { title: "Pipelines · Oakportal" };

const GRID_STYLE = { "--min": "280px" } as CSSProperties;

export default async function Page() {
  const ctx = await requireCtx();
  const pipelines = await listPipelines(ctx, {});
  const details = await Promise.all(
    pipelines.map(async (pipeline) => {
      const [detail, health] = await Promise.all([
        getPipeline(ctx, { pipelineId: pipeline.id }),
        getPipelineHealth(ctx, { pipelineId: pipeline.id }),
      ]);
      const live = detail.versions.find((version) => !version.isDraft);
      return {
        id: pipeline.id,
        name: pipeline.name,
        liveVersion: live ? live.version : null,
        liveStages: live ? live.stages.map((stage) => ({ id: stage.id, name: stage.name, actionType: stage.actionType })) : [],
        health,
      };
    }),
  );
  return (
    <>
      <PageHead
        breadcrumb="Work"
        title="Pipelines"
        subtitle="Reusable stage templates. Published versions never change; edits apply to new tasks only."
        actions={<NewPipelineButton />}
      />
      {details.length === 0 ? (
        <EmptyState title="No pipelines yet" description="Create a pipeline, add its stages and publish it." />
      ) : (
        <div className="grid" style={GRID_STYLE}>
          {details.map((item) => (
            <PipelineCard
              key={item.id}
              id={item.id}
              name={item.name}
              liveVersion={item.liveVersion}
              liveStages={item.liveStages}
              health={item.health}
            />
          ))}
        </div>
      )}
    </>
  );
}
