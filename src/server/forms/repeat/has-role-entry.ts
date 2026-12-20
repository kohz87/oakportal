export function hasRoleEntry(cell: unknown): boolean {
  if (typeof cell === "string") return cell.trim() !== "";
  if (Array.isArray(cell)) {
    return cell.some((item) => (typeof item === "string" ? item.trim() !== "" : item !== null && item !== undefined));
  }
  // A choice kept with its Other text or nested picks is an object with a value.
  return !!cell && typeof cell === "object" && typeof (cell as { value?: unknown }).value === "string" && (cell as { value: string }).value.trim() !== "";
}
