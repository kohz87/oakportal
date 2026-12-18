import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { buildOwnerOptions } from "../../_lib/build-owner-options";

// What the client head's stage and owner menus need. Only a person who may update companies gets menus (and the member list for the owner);
// anyone else gets plain text, and the members are not even loaded.
export async function loadHeadControls(ctx: Ctx) {
  const canUpdate = await hasPermission(ctx, "companies", "update");
  const ownerOptions = canUpdate ? buildOwnerOptions(await listWorkspaceMembers(ctx), ctx.userId) : [];
  return { canUpdate, ownerOptions };
}
