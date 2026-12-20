import { readAcraSleepOverride } from "./acra-sleep-override";

// The wait between two polls of a dataset download that is still being prepared.
export function getAcraPollBackoffMs(): number {
  const override = readAcraSleepOverride();
  if (override !== null) return override;
  return 10_000;
}
