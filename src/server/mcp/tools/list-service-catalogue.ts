import { z } from "zod";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { listFeeTemplates, type FeeTemplateRow } from "@/server/billing/fee-templates/list-fee-templates";
import { listCatalog } from "@/server/catalog/list-catalog";
import { assertLiveCompany } from "../assert-live-company";
import { defineMcpTool } from "../define-mcp-tool";
import { toAgentCatalogue } from "../output/to-agent-catalogue";

// Read-only catalogue for the agent, so it can name a variant when it proposes a service. With a companyId it also marks the
// variants the company already has active; that needs services:read, because it reveals the company's services.
export const listServiceCatalogueTool = defineMcpTool({
  name: "list_service_catalogue",
  inputShape: { companyId: z.string().trim().min(1).max(64).optional() },
  run: async (ctx, args) => {
    const { families } = await listCatalog(ctx, {});
    const live = families
      .flatMap((family) => family.variants)
      .filter((variant) => variant.isActive && variant.archivedAt === null);
    const feeRows = await Promise.all(live.map(async (variant) => [variant.id, await listFeeTemplates(ctx, variant.id)] as const));
    const fees = new Map<string, FeeTemplateRow[]>(feeRows);
    const activeVariantIds = new Set<string>();
    if (args.companyId !== undefined) {
      await requirePermission(ctx, "services", "read");
      await assertLiveCompany(ctx, args.companyId);
      const services = await getScopedDb(ctx).clientService.findMany({
        where: { companyId: args.companyId, deletedAt: null, status: { not: "ENDED" } },
        select: { serviceVariantId: true },
      });
      for (const service of services) activeVariantIds.add(service.serviceVariantId);
    }
    return { families: toAgentCatalogue(families, fees, activeVariantIds) };
  },
});
