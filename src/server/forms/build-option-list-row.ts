import type { Prisma } from "@/generated/prisma/client";
import { toInputJson } from "./to-input-json";
import type { BuiltInOptionList } from "./built-in-option-lists";

// One FormOptionPreset row for a built-in list. Protected: the person cannot rename or delete it.
export function buildOptionListRow(list: BuiltInOptionList, workspaceId: string, userId: string | null): Prisma.FormOptionPresetCreateManyInput {
  const entries = list.entries();
  return {
    workspaceId,
    name: list.name,
    normalizedKey: list.normalizedKey,
    builtInKey: list.builtInKey,
    allowCsvReplace: list.allowCsvReplace,
    isProtected: true,
    options: toInputJson(entries),
    optionCount: entries.length,
    createdById: userId,
    updatedById: userId,
  };
}
