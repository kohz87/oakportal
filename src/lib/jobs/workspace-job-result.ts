import { countNoun } from "@/lib/labels/count-noun";
import { jobResult } from "./job-result";

// jobResult for a job that goes through the workspaces one by one: names how many failed, when any did.
export function workspaceJobResult(detail: string, done: number, failed: number): string {
  return jobResult(failed > 0 ? detail + ", " + countNoun(failed, "workspace") + " failed" : detail, done, failed);
}
