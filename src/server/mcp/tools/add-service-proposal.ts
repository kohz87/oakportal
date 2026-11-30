import { z } from "zod";
import { getScopedDb } from "@/lib/db/scoped";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertNoSensitiveText } from "@/lib/score/assert-no-sensitive-text";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { describeVariantForAgent } from "@/server/client-services/describe-variant-for-agent";
import { assignServiceSchema } from "@/server/client-services/schemas";
import { SERVICE_ADD_KEY, SERVICE_REASON_KEY, SERVICE_START_KEY, SERVICE_YEAR_KEY } from "@/server/intake/appliers/onboarding-field-keys";
import { type AgentProposalField, createAgentProposal } from "../propose";
import { findPendingAgentProposal } from "../find-pending-agent-proposal";
import { defineMcpTool } from "../define-mcp-tool";
import { summariseVariantFees } from "../output/summarise-variant-fees";

// Proposes adding a service to a company. Nothing is assigned, and no billing schedule is made, until a person approves it.
// The start date defaults to today in Singapore, since the add-service screen always sends one.
export const addServiceProposalTool = defineMcpTool({
  name: "add_service_proposal",
  inputShape: {
    companyId: z.string().trim().min(1).max(64),
    serviceVariantId: z.string().trim().min(1).max(64),
    startDate: z.iso.date().optional(),
    engagementStartYearOfAssessment: z.number().int().min(1900).max(2200).optional(),
    reason: z.string().trim().min(1).max(500),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "services", "create");
    assertNoSensitiveText(args.reason, "Remove ID numbers and secrets from this proposal.");
    const scoped = getScopedDb(ctx);
    const company = await scoped.company.findFirst({ where: { id: args.companyId, deletedAt: null }, select: { name: true } });
    if (!company) throw new NotFoundError("Company not found.");
    const view = await describeVariantForAgent(ctx, args.serviceVariantId);
    const activeWhere = { companyId: args.companyId, serviceVariantId: args.serviceVariantId, deletedAt: null, status: { not: "ENDED" as const } };
    if (await scoped.clientService.findFirst({ where: activeWhere, select: { id: true } })) {
      throw new ConflictError("This company already has an active service of this variant.");
    }
    const dedupeKey = "addService:" + args.companyId + ":" + args.serviceVariantId;
    if (await findPendingAgentProposal(ctx, "services", dedupeKey)) {
      throw new ConflictError("A proposal for this is already waiting in the inbox.");
    }
    const startDay = args.startDate ?? singaporeDayKey(new Date());
    // The same schema the add itself runs, so a bad date or year is refused now rather than when the approver applies it.
    parseOrThrow(assignServiceSchema, {
      companyId: args.companyId,
      serviceVariantId: args.serviceVariantId,
      startDate: startDay,
      engagementStartYearOfAssessment: args.engagementStartYearOfAssessment ?? null,
    });
    const variantName = view.variant.name;
    const fields: AgentProposalField[] = [
      {
        fieldKey: SERVICE_ADD_KEY,
        label: "Add " + view.variant.familyName + " / " + variantName + ". Creates its billing schedule: " + summariseVariantFees(view.fees),
        incomingValue: variantName,
      },
      { fieldKey: SERVICE_START_KEY, label: "Start date", incomingValue: startDay },
      { fieldKey: SERVICE_REASON_KEY, label: "Reason", incomingValue: args.reason },
    ];
    if (args.engagementStartYearOfAssessment !== undefined) {
      fields.push({ fieldKey: SERVICE_YEAR_KEY, label: "Engagement starts in year of assessment", incomingValue: args.engagementStartYearOfAssessment });
    }
    return createAgentProposal(ctx, {
      resource: "services",
      companyId: args.companyId,
      title: ("Add service: " + variantName + " for " + company.name).slice(0, 250),
      summary: "Proposed adding " + variantName + " to " + company.name + " with " + view.fees.length + " default fee line(s)",
      changes: {
        op: "addService",
        companyId: args.companyId,
        serviceVariantId: args.serviceVariantId,
        variantVersion: view.variant.version,
        feeDigest: view.feeDigest,
        startDate: startDay,
        engagementStartYearOfAssessment: args.engagementStartYearOfAssessment ?? null,
        dedupeKey,
      },
      fields,
    });
  },
});
