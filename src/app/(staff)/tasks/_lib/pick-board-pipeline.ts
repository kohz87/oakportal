import type { PipelineTaskCount } from "@/server/tasks/count-tasks-by-pipeline";

export type BoardPipelineOption = { name: string; open: number };
export type BoardPipelinePick = { options: BoardPipelineOption[]; selected: string | null; pipelineId: string | null };

// The board shows one pipeline at a time, so its columns are that pipeline's real stages. The asked-for pipeline (by name)
// is used when it has tasks; otherwise the one with the most open tasks. The counts cover every matching task, not one page.
export function pickBoardPipeline(counts: readonly PipelineTaskCount[], requested: string | undefined): BoardPipelinePick {
  const options = counts.map((count) => ({ name: count.name, open: count.open }));
  const chosen = (requested ? counts.find((count) => count.name === requested) : undefined) ?? counts[0];
  return { options, selected: chosen?.name ?? null, pipelineId: chosen?.pipelineId ?? null };
}
