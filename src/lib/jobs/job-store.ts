import type { JobDefinition } from "./types";

// The in-memory job registry for this process, shared by the registry functions.
export const jobs = new Map<string, JobDefinition>();
