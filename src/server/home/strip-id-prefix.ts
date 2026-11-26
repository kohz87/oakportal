// The record id inside a Home row id: "task-abc" with prefix "task-" gives "abc".
export function stripIdPrefix(id: string, prefix: string): string {
  return id.startsWith(prefix) ? id.slice(prefix.length) : id;
}
