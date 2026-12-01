import { AppError } from "@/lib/errors";

const TASK_KEYS = ["title", "description", "companyId", "ownerId", "priority", "deadlineOccurrenceId", "pipelineVersionId", "internal"] as const;

// An agent task proposal keeps the createTask input in changes ({ op: "createTask", ... }). The due date was stored as a
// date (UTC midnight), so it goes back to a yyyy-mm-dd day. Missing and null values are left out for the service.
export function toCreateTaskInput(changes: unknown): Record<string, unknown> {
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw new AppError("This task proposal has no details to create.", "CHANGES_INVALID", 422);
  }
  const record = changes as Record<string, unknown>;
  if (record.op !== "createTask") {
    throw new AppError("Only new-task proposals can be approved here. Reject this one and make the change in the portal.", "UNSUPPORTED_RESOURCE", 422);
  }
  const input: Record<string, unknown> = {};
  for (const key of TASK_KEYS) {
    if (record[key] !== undefined && record[key] !== null) input[key] = record[key];
  }
  if (typeof record.dueDate === "string") input.dueDate = record.dueDate.slice(0, 10);
  return input;
}
