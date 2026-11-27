// Task stages do not point back at pipeline stages, so a stage limit is matched on position and name.
export function stageLimitKey(position: number, name: string): string {
  return String(position) + ":" + name;
}
