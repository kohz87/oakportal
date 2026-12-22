import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { countPresetUsage } from "./count-preset-usage";

// The workspace's reusable option lists, by name, each with how many questions use it and what can be done to it. The SSIC list
// counts the workspace's live codes when it has any, otherwise its own stored choices (the same rule the public page uses), and is
// never replaced by a file: its codes are managed in Setup.
export async function listOptionPresets(ctx: Ctx) {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const rows = await scoped.formOptionPreset.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, isProtected: true, optionCount: true, allowCsvReplace: true, builtInKey: true, updatedAt: true },
  });
  const usage = await countPresetUsage(scoped, rows.map((row) => row.id));
  const liveSsic = rows.some((row) => row.builtInKey === "ssic") ? await scoped.ssicCode.count({ where: { archivedAt: null } }) : 0;
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    isProtected: row.isProtected,
    builtInKey: row.builtInKey,
    optionCount: row.builtInKey === "ssic" && liveSsic > 0 ? liveSsic : row.optionCount,
    usage: usage[row.id] ?? 0,
    canRename: !row.isProtected,
    canReplace: row.allowCsvReplace && row.builtInKey !== "ssic",
    managedElsewhereHref: row.builtInKey === "ssic" ? "/setup/ssic" : undefined,
    updatedAt: row.updatedAt,
  }));
}
