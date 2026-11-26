import type { Metadata } from "next";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { firstParam } from "@/lib/url/first-param";
import { getPipeline } from "@/server/pipelines/get-pipeline";
import { getPipelineHealth } from "@/server/pipelines/get-pipeline-health";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { ArchivedPipelineList } from "./_components/ArchivedPipelineList";
import { NewPipelineButton } from "./_components/NewPipelineButton";
import { PipelineCard } from "./_components/PipelineCard";
import { PipelinesViewSwitch } from "./_components/PipelinesViewSwitch";

export const metadata: Metadata = { title: "Pipelines · Oakportal" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const archived = firstParam((await searchParams).show) === "archived";
  const ctx = await requireCtx();
  const [pipelines, canCreate, canUpdate] = await Promise.all([
    listPipelines(ctx, { archived }),
    hasPermission(ctx, "pipelines", "create"),
    hasPermission(ctx, "pipelines", "update"),
  ]);
  const header = (
    <>
      <PageHead
        breadcrumb="Work"
        title="Pipelines"
        subtitle="Reusable stage templates. Published versions never change; edits apply to new tasks only."
        actions={<NewPipelineButton />}
      />
      <div className="tools">
        <PipelinesViewSwitch archived={archived} />
      </div>
    </>
  );
  if (archived) {
    return (
      <>
        {header}
        <ArchivedPipelineList pipelines={pipelines} canUpdate={canUpdate} />
      </>
    );
  }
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
      {header}
      {details.length === 0 ? (
        <EmptyState title="No pipelines yet" description="Create a pipeline, add its stages and publish it." />
      ) : (
        <div className="grid min-280">
          {details.map((item) => (
            <PipelineCard
              key={item.id}
              id={item.id}
              name={item.name}
              liveVersion={item.liveVersion}
              liveStages={item.liveStages}
              health={item.health}
              canCreate={canCreate}
              canUpdate={canUpdate}
            />
          ))}
        </div>
      )}
    </>
  );
}
