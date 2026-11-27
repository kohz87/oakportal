import type { PillTone, SelectOption } from "@/components/ui";
import { readStoredConfig } from "@/server/pipelines/read-stored-config";
import { branchLabel } from "../../_lib/branch-label";
import { keptSettingsOf } from "../../_lib/kept-settings-of";
import { laterStageOptions } from "../../_lib/later-stage-options";
import { stageTypeLabel } from "../../_lib/stage-type-labels";
import { stageTypeTone } from "../../_lib/stage-type-tone";

export type DraftSourceStage = {
  id: string;
  name: string;
  description: string | null;
  position: number;
  actionType: string;
  isRequired: boolean;
  limitDays?: number | null;
  actionConfig: unknown;
};

// One stage of the draft, as the builder shows and edits it.
export type DraftRow = {
  id: string;
  position: number;
  name: string;
  description: string;
  actionType: string;
  typeLabel: string;
  typeTone: PillTone;
  isRequired: boolean;
  limitDays: number | null;
  branchTargetId: string;
  branchText: string | null;
  checklistText: string;
  keptSettings: string;
  branchOptions: SelectOption[];
};

// Turns the draft's stages into builder rows, in position order.
export function toDraftRows(stages: readonly DraftSourceStage[]): DraftRow[] {
  const names = new Map<string, string>(stages.map((stage) => [stage.id, stage.name] as const));
  return stages.map((stage) => {
    const config = readStoredConfig(stage.actionConfig);
    return {
      id: stage.id,
      position: stage.position,
      name: stage.name,
      description: stage.description ?? "",
      actionType: stage.actionType,
      typeLabel: stageTypeLabel(stage.actionType),
      typeTone: stageTypeTone(stage.actionType),
      isRequired: stage.isRequired,
      limitDays: stage.limitDays ?? null,
      branchTargetId: config.branches[0]?.goToStageId ?? "",
      branchText: branchLabel(config.branches, names),
      checklistText: config.checklistItems.map((item) => item.label).join("\n"),
      keptSettings: JSON.stringify(keptSettingsOf(config)),
      branchOptions: laterStageOptions(stages, stage.position),
    };
  });
}
