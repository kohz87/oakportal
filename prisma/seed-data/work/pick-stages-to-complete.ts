export type StageRef = { id: string; position: number; status: string };

// The ids of the stages to complete, in position order, so that `target` stages are finished in total.
// Stages already finished count toward the target and are never returned.
export function pickStagesToComplete(stages: readonly StageRef[], target: number): string[] {
  const ordered = [...stages].sort((a, b) => a.position - b.position);
  const finished = ordered.filter((stage) => stage.status === "COMPLETED" || stage.status === "SKIPPED").length;
  const needed = Math.max(0, target - finished);
  return ordered
    .filter((stage) => stage.status === "NOT_STARTED")
    .slice(0, needed)
    .map((stage) => stage.id);
}
