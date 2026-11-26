import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "./assert-person-write";
import { syncMasSchema } from "./schemas";

// MAS sync needs the MAS connector, which is not built yet. Permission is checked first; the parsers in ./mas
// are ready for it. Until then every call refuses with the same message.
export async function syncMasRates(ctx: Ctx, input: unknown): Promise<never> {
  parseOrThrow(syncMasSchema, input);
  await requirePermission(ctx, "fx", "update");
  assertPersonWrite(ctx);
  throw new ConflictError("MAS sync is set up in Setup › Connectors");
}
