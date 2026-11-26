import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { endService } from "../../../src/server/client-services/end-service";
import { pauseClientService } from "../../../src/server/client-services/pause-client-service";
import { generateServiceCycles } from "../../../src/server/client-services/generate-service-cycles";
import type { AssignmentSeed } from "./client-service-seed-data";

// Brings a seeded service to its mockup state: ended on its end date, paused through pauseClientService, and cycles and deadlines generated when the mockup shows a schedule.
export async function applySeedServiceState(db: PrismaClient, ctx: Ctx, serviceId: string, seed: AssignmentSeed): Promise<void> {
  const service = await db.clientService.findUniqueOrThrow({ where: { id: serviceId }, select: { status: true } });
  if (seed.status === "ENDED" && service.status !== "ENDED") {
    if (!seed.endDate) throw new Error("Seed bug: an ended service needs an end date");
    await endService(ctx, { clientServiceId: serviceId, endDate: seed.endDate, reason: "Client moved this work in-house" });
  }
  if (seed.status === "PAUSED" && service.status !== "PAUSED") {
    await pauseClientService(ctx, { clientServiceId: serviceId, reason: "Waiting for contract" });
  }
  // Only services with rule links have cycles to generate; without this check a no-rule service would write an audit row each run.
  if (seed.generate) {
    const links = await db.clientServiceDeadlineRule.count({ where: { clientServiceId: serviceId } });
    const cycles = await db.serviceCycle.count({ where: { clientServiceId: serviceId } });
    if (links > 0 && cycles === 0) await generateServiceCycles(ctx, { clientServiceId: serviceId });
  }
}
