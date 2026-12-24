import { asRecord } from "../as-record";

// What an agent's proposal does, by the name its service gave it ("createTask"). A logged communication carries no name of its own.
// Null when the proposal does not say.
export function proposalOp(resource: string, changes: unknown): string | null {
  const record = asRecord(changes);
  for (const value of [record?.op, record?.operation]) if (typeof value === "string" && value !== "") return value;
  return resource === "communication" && typeof record?.body === "string" ? "logCommunication" : null;
}
