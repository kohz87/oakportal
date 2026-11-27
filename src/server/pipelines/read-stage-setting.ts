import { readStoredConfig } from "./read-stored-config";

// One text setting of a stage (for example formId), or null when it is missing or empty.
export function readStageSetting(actionConfig: unknown, key: string): string | null {
  const value = readStoredConfig(actionConfig)[key];
  return typeof value === "string" && value.trim() !== "" ? value : null;
}
