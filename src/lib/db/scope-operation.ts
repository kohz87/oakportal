import { checkWriteData } from "./check-write-data";
import { isRecord } from "./is-record";
import { scopeCreateData } from "./scope-create-data";
import { scopeWhere } from "./scope-where";

const READ_OPERATIONS = ["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "aggregate", "groupBy"];
const WRITE_OPERATIONS = ["update", "updateMany", "delete", "deleteMany"];
const CREATE_OPERATIONS = ["create", "createMany", "createManyAndReturn"];

// Default-deny: any operation not listed here throws rather than running unscoped.
export function scopeOperationArgs(operation: string, args: unknown, workspaceId: string): Record<string, unknown> {
  const input: Record<string, unknown> = isRecord(args) ? { ...args } : {};
  if (READ_OPERATIONS.includes(operation) || WRITE_OPERATIONS.includes(operation)) {
    input.where = scopeWhere(input.where, workspaceId);
  }
  if (WRITE_OPERATIONS.includes(operation) && "data" in input) {
    checkWriteData(input.data, workspaceId);
  }
  if (CREATE_OPERATIONS.includes(operation)) {
    input.data = scopeCreateData(input.data, workspaceId);
  }
  if (operation === "upsert") {
    input.where = scopeWhere(input.where, workspaceId);
    input.create = scopeCreateData(input.create, workspaceId);
    checkWriteData(input.update, workspaceId);
  }
  const known = [...READ_OPERATIONS, ...WRITE_OPERATIONS, ...CREATE_OPERATIONS, "upsert"];
  if (!known.includes(operation)) {
    throw new Error("Operation " + operation + " is not supported on workspace-scoped models.");
  }
  return input;
}
