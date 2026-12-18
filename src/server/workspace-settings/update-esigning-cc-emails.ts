import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { writeEsigningCcEmails } from "@/lib/workspace/write-esigning-cc-emails";
import { requirePersonActor } from "./require-person-actor";
import { esigningCcSchema } from "./schemas";

// Saves who always gets a copy of a new envelope. Only a signed-in person with workspace update may change it.
export async function updateEsigningCcEmails(ctx: Ctx, input: unknown): Promise<string[]> {
  const values = parseOrThrow(esigningCcSchema, input);
  requirePersonActor(ctx);
  await requirePermission(ctx, "workspace", "update");
  return writeEsigningCcEmails(ctx, () => values.emails);
}
