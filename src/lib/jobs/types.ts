type LogFields = Record<string, unknown>;

// Logger handed to a job handler. Every line carries the job name and run id.
export interface JobLogger {
  debug: (message: string, fields?: LogFields) => void;
  info: (message: string, fields?: LogFields) => void;
  warn: (message: string, fields?: LogFields) => void;
  error: (message: string, fields?: LogFields) => void;
}

export interface JobContext {
  runId: string;
  log: JobLogger;
}

// A job handler should be idempotent: running it twice for the same period must not double-apply work.
// It may return a short detail string, which is saved on the JobRun row.
export type JobHandler = (ctx: JobContext) => Promise<string | void>;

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
  | { status: "SKIPPED"; skipped: true; reason: string };
