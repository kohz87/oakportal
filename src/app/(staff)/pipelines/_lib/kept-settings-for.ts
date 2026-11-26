import { parseKeptSettings } from "./parse-kept-settings";

// The settings a saved stage keeps. They are kept only while the stage keeps its type; a type change resets them.
export function keptSettingsFor(originalType: string | undefined, actionType: string, raw: string | undefined): Record<string, unknown> {
  if (originalType === undefined || originalType !== actionType) return {};
  return parseKeptSettings(raw);
}
