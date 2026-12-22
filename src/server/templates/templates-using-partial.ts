import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { liveTemplatesUsingPartial } from "./live-templates-using-partial";

// Every live template a change to the partial reaches, by name, for someone who may read templates.
export async function templatesUsingPartial(ctx: Ctx, key: string): Promise<{ id: string; name: string }[]> {
  await requirePermission(ctx, "templates", "read");
  return liveTemplatesUsingPartial(getScopedDb(ctx), key);
}
