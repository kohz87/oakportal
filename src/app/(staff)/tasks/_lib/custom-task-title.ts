import { AD_HOC_PIPELINE_NAME } from "@/server/pipelines/ad-hoc-pipeline-name";
import { AD_HOC_TASK_TITLE, defaultTaskTitle } from "@/server/tasks/default-task-title";

// The task's own title, or null when it is only the one filled in from the pipeline and company.
export function customTaskTitle(title: string, pipelineName: string | null, companyName: string | null): string | null {
  const bases: string[] = [];
  if (pipelineName !== null) bases.push(pipelineName);
  if (pipelineName === null || pipelineName === AD_HOC_PIPELINE_NAME) bases.push(AD_HOC_TASK_TITLE);
  const automatic = bases.flatMap((base) => [base, defaultTaskTitle(base, companyName)]);
  return automatic.includes(title) ? null : title;
}
