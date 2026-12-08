import type { CalendarSourceKindValue } from "./calendar-types";

const REST = /^(DEADLINE|TASK):([A-Za-z0-9_-]{1,64})$/;

// Reads a tag value. Anything that is not exactly "<this workspace's id>:<KIND>:<id>" is not ours and gives null.
export function parseEventTag(value: unknown, workspaceId: string): { kind: CalendarSourceKindValue; sourceId: string } | null {
  if (typeof value !== "string" || !value.startsWith(workspaceId + ":")) return null;
  const match = REST.exec(value.slice(workspaceId.length + 1));
  return match ? { kind: match[1] as CalendarSourceKindValue, sourceId: match[2] as string } : null;
}
