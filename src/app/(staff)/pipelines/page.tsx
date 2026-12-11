import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { formatDate } from "@/lib/time/format";
import { firstParam } from "@/lib/url/first-param";
import { getPipeline } from "@/server/pipelines/get-pipeline";
import { getPipelinesHealth } from "@/server/pipelines/get-pipelines-health";
import { listLiveStages } from "@/server/pipelines/list-live-stages";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { ArchivedPipelineList } from "./_components/ArchivedPipelineList";
import { NewPipelineButton } from "./_components/NewPipelineButton";
import { DuplicatePipelineButton } from "./_components/DuplicatePipelineButton";
import { PipelineBuilder } from "./_components/PipelineBuilder";
import { PipelineCard } from "./_components/PipelineCard";
import { PipelineChartCard } from "./_components/PipelineChartCard";
import { PipelinesViewSwitch } from "./_components/PipelinesViewSwitch";

export const metadata: Metadata = { title: "Pipelines · Oakportal" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const archived = firstParam(query.show) === "archived";
  const picked = firstParam(query.pipeline);
  const ctx = await requireCtx();
  const [pipelines, canCreate, canUpdate] = await Promise.all([
    listPipelines(ctx, { archived }),
    hasPermission(ctx, "pipelines", "create"),
    hasPermission(ctx, "pipelines", "update"),
  ]);
  const selectedId = pipelines.find((pipeline) => pipeline.id === picked)?.id ?? pipelines[0]?.id;
  const header = (
    <>
      <PageHead
        title="Pipelines"
        subtitle={
          archived
            ? "Archived pipelines are not offered for new tasks; tasks already on them keep working."
            : "Reusable stage templates. Published versions never change; edits apply to new tasks only."
        }
        actions={
          <>
            {canCreate && selectedId && !archived ? (
              <DuplicatePipelineButton pipelineId={selectedId} name={pipelines.find((pipeline) => pipeline.id === selectedId)?.name ?? "this pipeline"} />
            ) : null}
            <NewPipelineButton />
          </>
        }
      />
    </>
  );
  if (archived) {
    return (
      <>
        {header}
        <PipelinesViewSwitch archived />
        <ArchivedPipelineList pipelines={pipelines} canUpdate={canUpdate} />
      </>
    );
  }
  // Copies share a name, so their cards and chips also show the created date.
  const nameCount = new Map<string, number>();
  for (const pipeline of pipelines) nameCount.set(pipeline.name, (nameCount.get(pipeline.name) ?? 0) + 1);
  const createdOn = (pipeline: (typeof pipelines)[number]) => ((nameCount.get(pipeline.name) ?? 0) > 1 ? formatDate(pipeline.createdAt) : null);
  const canBuild = canUpdate && pipelines.length > 0;
  const builderId = pipelines.find((pipeline) => pipeline.id === picked)?.id ?? pipelines[0]?.id;
  const builder = canBuild && builderId ? await getPipeline(ctx, { pipelineId: builderId }) : null;
  // Three batched reads for all the cards, not seven queries per pipeline.
  const [healthById, stagesByVersion] = await Promise.all([
    getPipelinesHealth(ctx, pipelines.map((pipeline) => pipeline.id)),
    listLiveStages(ctx, pipelines.flatMap((pipeline) => (pipeline.liveVersion ? [pipeline.liveVersion.id] : []))),
  ]);
  const details = pipelines.map((pipeline) => ({
    id: pipeline.id,
    name: pipeline.name,
    createdOn: createdOn(pipeline),
    liveVersion: pipeline.liveVersion ? pipeline.liveVersion.version : null,
    liveStages: pipeline.liveVersion ? (stagesByVersion.get(pipeline.liveVersion.id) ?? []) : [],
    health: healthById.get(pipeline.id)!,
  }));
  return (
    <>
      {header}
      {details.length === 0 ? (
        <>
          <EmptyState title="No pipelines yet" description="Create a pipeline, add its stages and publish it." />
          <PipelinesViewSwitch archived={false} />
        </>
      ) : (
        <div className="grid min-340 pipe-grid">
          {details.map((item) => (
            <div key={item.id} className="pipe-item">
              <PipelineCard
                id={item.id}
                name={item.name}
                liveVersion={item.liveVersion}
                liveStages={item.liveStages}
                openTasks={item.health.openTasks}
                createdOn={item.createdOn}
                canCreate={canCreate}
                canUpdate={canUpdate}
              />
              {item.health.stages.length > 0 ? <PipelineChartCard name={item.name} health={item.health} /> : null}
            </div>
          ))}
        </div>
      )}
      {builder ? (
        <>
          {pipelines.length > 1 ? (
            <div className="chips" role="group" aria-label="Pipeline to edit">
              {pipelines.map((pipeline) => (
                <Link key={pipeline.id} href={"/pipelines?pipeline=" + pipeline.id} className={pipeline.id === builder.id ? "chip on" : "chip"}>
                  {pipeline.name}
                  {createdOn(pipeline) ? " · " + createdOn(pipeline) : ""}
                </Link>
              ))}
            </div>
          ) : null}
          <PipelineBuilder pipeline={builder} />
        </>
      ) : null}
    </>
  );
}
