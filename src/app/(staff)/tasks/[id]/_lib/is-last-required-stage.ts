type StageLike = { id: string; status: string; isRequired: boolean };

// True when finishing the current stage finishes the task: no other stage that is required is still to do. Optional and skipped
// stages left over do not count, so the button says "Complete task" then.
export function isLastRequiredStage(stages: readonly StageLike[], current: { id: string }): boolean {
  return !stages.some((stage) => stage.id !== current.id && stage.isRequired && stage.status !== "COMPLETED" && stage.status !== "SKIPPED");
}
