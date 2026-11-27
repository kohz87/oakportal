import type { PillTone } from "@/components/ui";
import { STAGE_TYPE_OPTIONS } from "./stage-type-labels";

// The mockup's colour for a stage type (grey for an unknown one).
export function stageTypeTone(actionType: string): PillTone {
  return STAGE_TYPE_OPTIONS.find((item) => item.value === actionType)?.tone ?? "grey";
}
