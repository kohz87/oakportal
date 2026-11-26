import { jobs } from "./job-store";
import type { JobDefinition } from "./types";

export function getJob(name: string): JobDefinition | undefined {
  return jobs.get(name);
}
