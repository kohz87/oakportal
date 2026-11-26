export function segments(path: string): string[] {
  return path.split("/").filter((s) => s !== "");
}
