import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadRequestSummaries } from "./load-request-summaries";
import { REQUEST_RESOURCE } from "./request-resource";
import type { RequestSummary } from "./request-summary";
import { requestIdSchema } from "./schemas";

// One document request with its recipients and checklist.
export async function getRequest(ctx: Ctx, requestId: string): Promise<RequestSummary> {
  const id = parseOrThrow(requestIdSchema, requestId);
  await requirePermission(ctx, REQUEST_RESOURCE, "read");
  const [found] = await loadRequestSummaries(ctx, { requestId: id });
  if (!found) throw new NotFoundError("Document request not found.");
  return found;
}
