// Which source a conversion prefers. Workspace settings have no column for this yet, so the default is a constant.
export const RATE_PREFERENCES = ["MAS_MONTHLY", "MAS_DAILY"] as const;
export type RatePreference = (typeof RATE_PREFERENCES)[number];
export const DEFAULT_RATE_PREFERENCE: RatePreference = "MAS_MONTHLY";
