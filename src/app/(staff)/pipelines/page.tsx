import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { firstParam } from "@/lib/url/first-param";
import { getPipeline } from "@/server/pipelines/get-pipeline";
import { getPipelineHealth } from "@/server/pipelines/get-pipeline-health";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { ArchivedPipelineList } from "./_components/ArchivedPipelineList";
import { duplicatePipelineAction } from "./actions/duplicate-pipeline-action";
import { NewPipelineButton } from "./_components/NewPipelineButton";
import { PipelineActionButton } from "./_components/PipelineActionButton";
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
        subtitle="Reusable stage templates. Published versions never change; edits apply to new tasks only."
        actions={
          <>
            {canCreate && selectedId && !archived ? (
              <PipelineActionButton action={duplicatePipelineAction} pipelineId={selectedId} label="Duplicate" size="md" />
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
        <ArchivedPipelineList pipelines={pipelines} canUpdate={canUpdate} />
        <PipelinesViewSwitch archived />
      </>
    );
  }
  const canBuild = canUpdate && pipelines.length > 0;
  const builderId = pipelines.find((pipeline) => pipeline.id === picked)?.id ?? pipelines[0]?.id;
  const builder = canBuild && builderId ? await getPipeline(ctx, { pipelineId: builderId }) : null;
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
        <>
          <EmptyState title="No pipelines yet" description="Create a pipeline, add its stages and publish it." />
          <PipelinesViewSwitch archived={false} />
        </>
      ) : (
        <div className="grid min-340 pipe-grid">
          {details.map((item) => (
            <Fragment key={item.id}>
              <PipelineCard
                id={item.id}
                name={item.name}
                liveVersion={item.liveVersion}
                liveStages={item.liveStages}
                openTasks={item.health.openTasks}
                canCreate={canCreate}
                canUpdate={canUpdate}
              />
              {item.health.stages.length > 0 ? <PipelineChartCard name={item.name} health={item.health} /> : null}
            </Fragment>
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
