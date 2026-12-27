import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";

// Choosing somebody for an agreement from the contacts needs the right to read these. known: whom the agreement names already, who may stay whoever saves it.
export async function assertMayPickContacts(ctx: Ctx, ids: readonly string[], known: readonly string[] = []): Promise<void> {
  if (ids.some((id) => id.startsWith("contact:") && !known.includes(id))) await requirePermission(ctx, "contacts", "read");
}
