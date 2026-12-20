import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { loadSsicOptionList } from "./load-ssic-option-list";
import { readOptionsColumn } from "./read-options-column";

// Gives each linked question the choices of its list, without writing anything. A copy is never changed here: the row is returned
// as a new object with resolved choices. An unlinked question is returned as it is.
export async function resolvePresetOptions<T extends { optionPresetId: string | null; options: unknown }>(ctx: Ctx, rows: readonly T[]): Promise<T[]> {
  const ids = [...new Set(rows.flatMap((row) => (row.optionPresetId ? [row.optionPresetId] : [])))];
  if (ids.length === 0) return [...rows];
  const presets = await getScopedDb(ctx).formOptionPreset.findMany({
    where: { id: { in: ids } },
    select: { id: true, builtInKey: true, options: true },
  });
  const byId = new Map(presets.map((preset) => [preset.id, preset]));
  const ssic = presets.some((preset) => preset.builtInKey === "ssic") ? await loadSsicOptionList(ctx) : [];
  return rows.map((row) => {
    if (!row.optionPresetId) return row;
    const mapTo = readOptionsColumn(row.options).mapTo;
    const preset = byId.get(row.optionPresetId);
    if (!preset) return { ...row, options: { choices: [], mapTo } };
    const stored = readFieldOptions(preset.options).map((choice) => ({ value: choice.value, label: choice.label }));
    const choices = preset.builtInKey === "ssic" && ssic.length > 0 ? ssic : stored;
    return { ...row, options: { choices, mapTo, presetId: null } };
  });
}
