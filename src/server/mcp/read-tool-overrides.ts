import type { getScopedDb } from "@/lib/db/scoped";

// The saved on/off switches for the workspace, by tool name. Tools with no row are on, except act tools, which are off.
export async function readToolOverrides(scoped: ReturnType<typeof getScopedDb>): Promise<Map<string, boolean>> {
  const rows = await scoped.mcpToolSetting.findMany({ select: { toolName: true, enabled: true } });
  return new Map(rows.map((row) => [row.toolName, row.enabled]));
}
