import { keptSettingsOf } from "./kept-settings-of";

// Reads the kept settings the builder form carries back. Anything that is not an object becomes an empty object.
export function parseKeptSettings(raw: string | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
    return keptSettingsOf(value as Record<string, unknown>);
  } catch {
    return {};
  }
}
