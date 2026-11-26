export function textOrEmpty(value: unknown): string {
  return typeof value === "string" ? value : "";
}
