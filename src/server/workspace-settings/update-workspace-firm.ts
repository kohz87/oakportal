import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { writeWorkspaceFirm, type FirmDetails } from "@/lib/workspace/write-workspace-firm";
import { requirePersonActor } from "./require-person-actor";
import { workspaceFirmSchema } from "./schemas";

// Saves the firm address and UEN. Documents take them from here (placeholders firm.address and firm.uen).
export async function updateWorkspaceFirm(ctx: Ctx, input: unknown): Promise<FirmDetails> {
  const values = parseOrThrow(workspaceFirmSchema, input);
  requirePersonActor(ctx);
  await requirePermission(ctx, "workspace", "update");
  return writeWorkspaceFirm(ctx, values);
}
