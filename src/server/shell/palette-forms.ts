import type { Ctx } from "@/lib/ctx/types";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Up to `limit` forms (not archived or deleted) whose title contains the text, by title. Needs forms:read and stays inside the workspace.
export async function paletteForms(ctx: Ctx, search: string, limit: number) {
  await requirePermission(ctx, "forms", "read");
  return getScopedDb(ctx).form.findMany({
    where: { deletedAt: null, status: { not: "ARCHIVED" }, title: { contains: escapeLike(search), mode: "insensitive" } },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    take: limit,
    select: { id: true, title: true, status: true, submissionsCount: true, createdAt: true },
  });
}
