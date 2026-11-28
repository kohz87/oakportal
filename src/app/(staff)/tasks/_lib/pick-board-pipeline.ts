import type { PipelineTaskCount } from "@/server/tasks/count-tasks-by-pipeline";

export type BoardPipelineOption = { id: string; name: string; open: number };
/** selected and pipelineId are the same pipeline id (null when no task matches). */
export type BoardPipelinePick = { options: BoardPipelineOption[]; selected: string | null; pipelineId: string | null };

// The board shows one pipeline at a time, so its columns are that pipeline's real stages. The asked-for pipeline is read as
// an id; an old link that carries a name still works (the first pipeline of that name, most open first). Anything else gets
// the pipeline with the most open tasks. The counts cover every matching task, not one page.
export function pickBoardPipeline(counts: readonly PipelineTaskCount[], requested: string | undefined): BoardPipelinePick {
  const options = counts.map((count) => ({ id: count.pipelineId, name: count.name, open: count.open }));
  const asked = requested ? (counts.find((count) => count.pipelineId === requested) ?? counts.find((count) => count.name === requested)) : undefined;
  const chosen = asked ?? counts[0];
  return { options, selected: chosen?.pipelineId ?? null, pipelineId: chosen?.pipelineId ?? null };
}
