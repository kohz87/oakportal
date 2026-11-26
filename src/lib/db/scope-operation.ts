import { assertSafeQueryArgs } from "./assert-safe-query-args";
import { checkNested } from "./check-nested";
import { checkWriteData } from "./check-write-data";
import { isRecord } from "./is-record";
import { AUDIT_LOG_BLOCKED, CREATE_OPERATIONS, KNOWN_OPERATIONS, READ_OPERATIONS, WRITE_OPERATIONS } from "./scope-operation-constants";
import { scopeCreateData } from "./scope-create-data";
import { scopeWhere } from "./scope-where";

// Default-deny: any operation not listed here throws rather than running unscoped.
export function scopeOperationArgs(
  model: string,
  operation: string,
  args: unknown,
  workspaceId: string,
): Record<string, unknown> {
  if (!KNOWN_OPERATIONS.includes(operation)) {
    throw new Error("Operation " + operation + " is not supported on workspace-scoped models.");
  }
  if (model === "AuditLog" && AUDIT_LOG_BLOCKED.includes(operation)) {
    throw new Error("AuditLog is append-only: " + operation + " is not allowed.");
  }
  assertSafeQueryArgs(model, args);
  const input: Record<string, unknown> = isRecord(args) ? { ...args } : {};
  if (READ_OPERATIONS.includes(operation) || WRITE_OPERATIONS.includes(operation)) {
    input.where = scopeWhere(input.where, workspaceId);
  }
  if (WRITE_OPERATIONS.includes(operation) && "data" in input) {
    checkNested(model, input.data);
    checkWriteData(input.data, workspaceId);
  }
  if (CREATE_OPERATIONS.includes(operation)) {
    checkNested(model, input.data);
    input.data = scopeCreateData(input.data, workspaceId);
  }
  if (operation === "upsert") {
    checkNested(model, input.create);
    checkNested(model, input.update);
    input.where = scopeWhere(input.where, workspaceId);
    input.create = scopeCreateData(input.create, workspaceId);
    checkWriteData(input.update, workspaceId);
  }
  return input;
}
