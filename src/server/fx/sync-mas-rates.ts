import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadDefaultConnector } from "@/server/connectors/load-default-connector";
import { assertPersonWrite } from "./assert-person-write";
import { syncMasSchema } from "./schemas";

// MAS sync reads the workspace's default MAS rates connector. With none set up it refuses and points to Setup. The
// parsers in ./mas are ready; the live import itself is not switched on yet, so a set-up connector is refused too.
export async function syncMasRates(ctx: Ctx, input: unknown): Promise<never> {
  parseOrThrow(syncMasSchema, input);
  await requirePermission(ctx, "fx", "update");
  assertPersonWrite(ctx);
  const connector = await loadDefaultConnector(ctx, "MAS_RATES");
  if (!connector) throw new ConflictError("MAS sync is set up in Setup › Connectors");
  throw new ConflictError("The MAS rates connector is set up, but the live rate import is not switched on yet.");
}
