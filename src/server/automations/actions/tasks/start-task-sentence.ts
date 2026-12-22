// The "What this will do" sentence for START_TASK, in plain words. The task is not started on anyone's behalf: its stages wait for people.
export function startTaskSentence(input: { pipelineName: string | null; titleTemplate: string; dueInDays: number | null }): string {
  const pipeline = input.pipelineName ? "a task from " + input.pipelineName : "a task";
  const title = input.titleTemplate.trim() !== "" ? ", titled " + input.titleTemplate.trim() : "";
  const due = input.dueInDays !== null ? ", due " + input.dueInDays + " day" + (input.dueInDays === 1 ? "" : "s") + " later" : "";
  return "Then start " + pipeline + title + due + ". People then work through its stages.";
}
