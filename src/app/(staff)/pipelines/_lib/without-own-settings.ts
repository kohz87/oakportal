import { STAGE_SETTING_KEYS } from "./stage-setting-keys";

// The kept settings of a stage without the ones its type owns (the form posts those again).
export function withoutOwnSettings(kept: Record<string, unknown>, actionType: string): Record<string, unknown> {
  const owned = STAGE_SETTING_KEYS[actionType] ?? [];
  return Object.fromEntries(Object.entries(kept).filter(([key]) => !owned.includes(key)));
}
