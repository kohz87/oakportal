import { OfficerRole } from "@/generated/prisma/client";
import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { OFFICER_CESSATION_KEY, OFFICER_ROLE_KEY } from "@/server/intake/appliers/agent-write-field-keys";
import { assertLiveCompany } from "../assert-live-company";
import { createAgentProposal, type AgentProposalField } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes a new role and/or an ended appointment for one officer. ID numbers are not part of this tool.
export const companyOfficerProposalTool = defineMcpTool({
  name: "company_officer_proposal",
  inputShape: {
    companyId: z.string().trim().min(1).max(64),
    officerId: z.string().trim().min(1).max(64),
    role: z.enum(Object.values(OfficerRole) as [OfficerRole, ...OfficerRole[]]).optional(),
    cessationDate: z.iso.date().optional(),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "companies", "update");
    if (args.role === undefined && args.cessationDate === undefined) {
      throw new ValidationError("Give a role or a cessation date to change.");
    }
    await assertLiveCompany(ctx, args.companyId);
    const officer = await getScopedDb(ctx).companyOfficer.findFirst({
      where: { id: args.officerId, companyId: args.companyId },
      select: { id: true, name: true, role: true, cessationDate: true, appointmentDate: true },
    });
    if (!officer) throw new NotFoundError("Officer not found.");
    if (args.cessationDate !== undefined && officer.appointmentDate && args.cessationDate < officer.appointmentDate.toISOString().slice(0, 10)) {
      throw new ValidationError("The cessation date cannot be before the appointment date.");
    }
    const fields: AgentProposalField[] = [];
    if (args.role !== undefined) fields.push({ fieldKey: OFFICER_ROLE_KEY, label: "Role of " + officer.name, incomingValue: args.role });
    if (args.cessationDate !== undefined) {
      fields.push({ fieldKey: OFFICER_CESSATION_KEY, label: "Ends appointment of " + officer.name, incomingValue: args.cessationDate });
    }
    const cessationDay = officer.cessationDate ? officer.cessationDate.toISOString().slice(0, 10) : null;
    return createAgentProposal(ctx, {
      resource: "companies",
      title: "Officer change: " + officer.name.slice(0, 200),
      summary: "Proposed an officer change for " + officer.name.slice(0, 120),
      companyId: args.companyId,
      changes: { op: "companyOfficer", companyId: args.companyId, officerId: officer.id, from: { role: officer.role, cessationDay } },
      fields,
    });
  },
});
