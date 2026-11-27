"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { loadStageSettingOptions, type StageSettingOptions } from "@/server/pipelines/load-stage-setting-options";

// The choices the stage builder's settings fields offer (forms, services, members, roles). Empty when not allowed.
export async function loadStageOptionsAction(): Promise<StageSettingOptions> {
  try {
    return await loadStageSettingOptions(await requireCtx());
  } catch {
    return { forms: [], variants: [], members: [], roles: [] };
  }
}
