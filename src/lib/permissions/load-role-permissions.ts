import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { permissionKey } from "./permission-key";

// One query per ctx object. The WeakMap drops the entry when the ctx is garbage collected.
const cache = new WeakMap<Ctx, Promise<ReadonlySet<string>>>();

// A ctx with roleId null (system jobs, client links) has no permissions. System jobs call services
// that take explicit system paths and do not use requirePermission.
export function loadRolePermissions(ctx: Ctx): Promise<ReadonlySet<string>> {
  if (ctx.roleId === null) return Promise.resolve(new Set<string>());
  const cached = cache.get(ctx);
  if (cached) return cached;
  const pending = db.rolePermission
    .findMany({
      // The role must belong to the ctx workspace, so a stale roleId from another workspace grants nothing.
      where: { roleId: ctx.roleId, role: { workspaceId: ctx.workspaceId } },
      select: { resource: true, action: true },
    })
    .then((rows) => new Set(rows.map((row) => permissionKey(row.resource, row.action))));
  cache.set(ctx, pending);
  pending.catch(() => cache.delete(ctx));
  return pending;
}
