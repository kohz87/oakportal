import type { ColumnDefault } from "./migration-change";

export function isNowDefault(value: ColumnDefault): boolean {
  return value !== null && typeof value === "object" && !Array.isArray(value) && value.$now === true;
}
