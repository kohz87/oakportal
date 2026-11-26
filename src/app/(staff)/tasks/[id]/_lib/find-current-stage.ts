export type StageStatusLike = { status: string };

// The stage a task is working on: the first one that is not completed or skipped.
export function findCurrentStage<T extends StageStatusLike>(stages: readonly T[]): T | undefined {
  return stages.find((stage) => stage.status !== "COMPLETED" && stage.status !== "SKIPPED");
}
