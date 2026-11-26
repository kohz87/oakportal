import { assertNoNestedWrites } from "./assert-no-nested-writes";
import { assertSafeQueryArgs } from "./assert-safe-query-args";
import { checkWriteData } from "./check-write-data";
import { isRecord } from "./is-record";
import { scopeCreateData } from "./scope-create-data";
import { scopeWhere } from "./scope-where";

const READ_OPERATIONS = ["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "aggregate", "groupBy"];
const WRITE_OPERATIONS = ["update", "updateMany", "delete", "deleteMany"];
const CREATE_OPERATIONS = ["create", "createMany", "createManyAndReturn"];
const KNOWN_OPERATIONS = [...READ_OPERATIONS, ...WRITE_OPERATIONS, ...CREATE_OPERATIONS, "upsert"];

// AuditLog is append-only through the scoped client.
const AUDIT_LOG_BLOCKED = ["update", "updateMany", "upsert", "delete", "deleteMany"];

// Json columns hold plain data, so object values in them are not nested writes.
const JSON_FIELDS: Record<string, readonly string[]> = {
  AuditLog: ["before", "after"],
  Proposal: ["changes"],
};

function checkNested(model: string, data: unknown): void {
  const rows = Array.isArray(data) ? data : [data];
  for (const row of rows) assertNoNestedWrites(model, row, JSON_FIELDS[model] ?? []);
}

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
