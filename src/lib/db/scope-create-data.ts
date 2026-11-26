import { isRecord } from "./is-record";

// Adds workspaceId to each row being created. A row naming another workspace, or setting the
// workspace relation (which could point elsewhere), is rejected.
export function scopeCreateData(data: unknown, workspaceId: string): unknown {
  if (Array.isArray(data)) return data.map((row) => scopeCreateData(row, workspaceId));
  if (!isRecord(data)) return data;
  if (data.workspace !== undefined) {
    throw new Error("Workspace scope violation: set the workspace through the scoped client, not a relation.");
  }
  if (data.workspaceId !== undefined && data.workspaceId !== workspaceId) {
    throw new Error("Workspace scope violation: row belongs to another workspace.");
  }
  return { ...data, workspaceId };
}
