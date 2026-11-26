import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeServiceChange } from "./propose-service-change";
import { reconcileServiceDeadlines } from "./reconcile-service-deadlines";
import { generateCyclesSchema } from "./schemas";

// Creates and refreshes the cycles and deadlines of a service (start to 18 months ahead, or its end date).
// Idempotent: it is the same reconcile the daily job runs. Persons need deadlines create; an agent only proposes.
export async function generateServiceCycles(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(generateCyclesSchema, input);
  await requirePermission(ctx, "deadlines", "create");
  const service = await getScopedDb(ctx).clientService.findFirst({ where: { id: data.clientServiceId, deletedAt: null } });
  if (!service) throw new NotFoundError("Service not found.");
  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "services",
      { operation: "GENERATE_CYCLES", clientServiceId: service.id },
      "Drafted by " + (ctx.actorName ?? "agent") + ": generate cycles for " + service.serviceName,
    );
  }
  return reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
}
