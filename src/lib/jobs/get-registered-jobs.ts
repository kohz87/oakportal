import { jobs } from "./job-store";
import type { JobDefinition } from "./types";

export function getRegisteredJobs(): JobDefinition[] {
  return [...jobs.values()];
}
