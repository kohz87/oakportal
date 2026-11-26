// A job handler should be idempotent: running it twice for the same period must not double-apply work.
// It may return a short detail string, which is saved on the JobRun row.
export type JobHandler = () => Promise<string | void>;

export interface JobDefinition {
  name: string;
  cronExpr: string;
  handler: JobHandler;
}

export interface RunJobOptions {
  workspaceId?: string;
}

export type RunJobOutcome =
  | { status: "SUCCEEDED"; runId: string; detail: string | null }
  | { status: "FAILED"; runId: string; detail: string }
  | { status: "SKIPPED"; reason: string };
