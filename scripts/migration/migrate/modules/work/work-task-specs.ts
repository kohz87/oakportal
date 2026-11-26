import { SOURCE_WORK } from "../../source-map/source-work";
import type { TableSpec } from "../../engine/types";

// Task pipelines and the tasks that run through them. Parents are copied first, in this order.
const TASK_MODELS = ["TaskPipeline", "TaskPipelineVersion", "TaskPipelineStage", "Task", "TaskStage", "TaskStageChecklistItem", "TaskStageOutcome"] as const;

export const TASK_SPECS: TableSpec[] = TASK_MODELS.map((name) => ({
  target: name,
  source: name,
  map: SOURCE_WORK,
  scope: "tenant",
}));
