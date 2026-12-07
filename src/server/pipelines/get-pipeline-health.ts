import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { getPipelinesHealth } from "./get-pipelines-health";
import { pipelineIdSchema } from "./schemas";

// Health of one pipeline (see getPipelinesHealth, which does the work for any number of pipelines).
export async function getPipelineHealth(ctx: Ctx, input: unknown) {
  const { pipelineId } = parseOrThrow(pipelineIdSchema, input);
  const health = (await getPipelinesHealth(ctx, [pipelineId])).get(pipelineId);
  if (!health) throw new NotFoundError("Pipeline not found.");
  return health;
}
