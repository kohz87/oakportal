import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadRequestSummaries } from "./load-request-summaries";
import { REQUEST_RESOURCE } from "./request-resource";
import type { RequestSummary } from "./request-summary";

// All document requests of one company, newest first.
export async function listRequestsForCompany(ctx: Ctx, companyId: string): Promise<RequestSummary[]> {
  await requirePermission(ctx, REQUEST_RESOURCE, "read");
  return loadRequestSummaries(ctx, { companyId });
}
