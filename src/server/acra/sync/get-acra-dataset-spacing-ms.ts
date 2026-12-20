import { readAcraSleepOverride } from "./acra-sleep-override";

// The pause between two dataset downloads. data.gov.sg allows more calls a minute with an API key, so the pause is shorter then.
export function getAcraDatasetSpacingMs(hasApiKey: boolean): number {
  const override = readAcraSleepOverride();
  if (override !== null) return override;
  return hasApiKey ? 3_000 : 13_000;
}
