import type { getScopedDb } from "@/lib/db/scoped";

// How many distinct questions use each list: linked by its column, or holding its id in the stored options (an old copy).
export async function countPresetUsage(db: ReturnType<typeof getScopedDb>, presetIds: readonly string[]): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const id of presetIds) counts[id] = 0;
  if (presetIds.length === 0) return counts;
  const fields = await db.formField.findMany({
    where: {
      OR: [
        { optionPresetId: { in: [...presetIds] } },
        ...presetIds.map((id) => ({ options: { path: ["presetId"], equals: id } })),
      ],
    },
    select: { id: true, optionPresetId: true, options: true },
  });
  for (const field of fields) {
    const used = new Set<string>();
    if (field.optionPresetId && presetIds.includes(field.optionPresetId)) used.add(field.optionPresetId);
    const copied = field.options && typeof field.options === "object" && !Array.isArray(field.options)
      ? (field.options as Record<string, unknown>).presetId
      : undefined;
    if (typeof copied === "string" && presetIds.includes(copied)) used.add(copied);
    for (const id of used) counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}
