import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listTemplatesSchema } from "./schemas";
import { escapeLike } from "@/lib/db/escape-like";

// Live templates in the caller's workspace, newest edits first. The HTML body is not loaded.
export async function listTemplates(ctx: Ctx, input: unknown = {}) {
  const filter = parseOrThrow(listTemplatesSchema, input);
  await requirePermission(ctx, "templates", "read");
  return getScopedDb(ctx).documentTemplate.findMany({
    where: {
      deletedAt: null,
      ...(filter.category ? { category: filter.category } : {}),
      ...(filter.q ? { name: { contains: escapeLike(filter.q), mode: "insensitive" as const } } : {}),
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      pageSize: true,
      version: true,
      isActive: true,
      updatedAt: true,
      placeholders: true,
    },
  });
}
