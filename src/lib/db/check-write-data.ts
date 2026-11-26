import { isRecord } from "./is-record";

// Updates may not move a row into another workspace, by scalar or by the workspace relation.
export function checkWriteData(data: unknown, workspaceId: string): void {
  if (Array.isArray(data)) {
    data.forEach((row) => checkWriteData(row, workspaceId));
    return;
  }
  if (!isRecord(data)) return;
  if (data.workspace !== undefined) {
    throw new Error("Workspace scope violation: row cannot move to another workspace.");
  }
  if (data.workspaceId !== undefined && data.workspaceId !== workspaceId) {
    throw new Error("Workspace scope violation: row cannot move to another workspace.");
  }
}
