import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { idInput } from "@/server/deadlines/schemas";
import { planCountsMatch } from "./plan-counts-match";
import { previewServiceDeadlineSetup } from "./preview-service-deadline-setup";
import { reconcileServiceDeadlines } from "./reconcile-service-deadlines";

const count = z.number().int().min(0);
const setupSchema = z.object({ serviceId: idInput, expected: z.object({ rulesToAttach: count, toAdd: count, toLink: count, toRedate: count, toCancel: count }) });

// Sets up the deadlines of one active service: gives it the deadline rules of its service type when it has none, adds the deadlines
// those rules plan, and links the deadlines the company already holds for the same filings to this service instead of making them
// twice. Needs services:update and deadlines:create. Running it again changes nothing. expected is the counts the person saw in
// previewServiceDeadlineSetup: the plan is built again first, and if the counts differ nothing is applied (the person previews again).
export async function setupServiceDeadlines(ctx: Ctx, input: unknown) {
  const { serviceId, expected } = parseOrThrow(setupSchema, input);
  // The preview checks the agent, the permissions and that the service is live and active, then counts what the run would do.
  const fresh = await previewServiceDeadlineSetup(ctx, { serviceId });
  if (!planCountsMatch(expected, fresh)) throw new ConflictError("The plan changed - preview again.");
  return reconcileServiceDeadlines(ctx, { clientServiceId: serviceId, attachMissingRules: true });
}
