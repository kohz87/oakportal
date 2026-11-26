import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { NotFoundError } from "@/lib/errors";
import { findCatalogueTool } from "@/lib/mcp/find-catalogue-tool";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMcpPerson } from "./assert-mcp-person";
import { setToolEnabledSchema } from "./schemas";

// Turns one MCP tool on or off for the workspace. Recorded in the audit log.
export async function setToolEnabled(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(setToolEnabledSchema, input);
  assertMcpPerson(ctx);
  await requirePermission(ctx, "mcp", "update");
  const tool = findCatalogueTool(data.toolName);
  if (!tool) throw new NotFoundError("That tool is not in the catalogue.");
  const scoped = getScopedDb(ctx);
  return scoped.$transaction(async (tx) => {
    const existing = await tx.mcpToolSetting.findFirst({ where: { toolName: tool.name }, select: { id: true } });
    const row = existing
      ? await tx.mcpToolSetting.update({
          where: { id: existing.id },
          data: { enabled: data.enabled, updatedById: ctx.userId },
        })
      : await tx.mcpToolSetting.create({
          data: {
            workspaceId: ctx.workspaceId,
            toolName: tool.name,
            enabled: data.enabled,
            updatedById: ctx.userId,
          },
        });
    await writeAudit(tx, ctx, {
      action: data.enabled ? "MCP_TOOL_ON" : "MCP_TOOL_OFF",
      resource: "mcp",
      resourceId: row.id,
      summary: (data.enabled ? "Turned on " : "Turned off ") + tool.name,
      after: { toolName: tool.name, enabled: data.enabled },
    });
    return row;
  });
}
