import type { Ctx } from "../../../src/lib/ctx/types";
import { listOptionPresets } from "../../../src/server/forms/list-option-presets";
import { saveOptionPreset } from "../../../src/server/forms/save-option-preset";
import { NATIONALITIES } from "./seed-forms-data";

const PRESET_NAME = "Nationalities";

// The reusable Nationalities list used by the onboarding form's dropdown. Finds the list when it exists, so a rerun
// never tries to create it twice. Returns the preset id.
export async function seedNationalityPreset(ctx: Ctx): Promise<string> {
  const existing = (await listOptionPresets(ctx)).find((preset) => preset.name === PRESET_NAME);
  if (existing) return existing.id;
  const saved = await saveOptionPreset(ctx, { name: PRESET_NAME, options: [...NATIONALITIES] });
  return saved.id;
}
