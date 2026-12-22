import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { Prisma } from "@/generated/prisma/client";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { automationEventKey } from "@/server/automations/events/automation-event-key";
import { emitAutomationEvent } from "@/server/automations/events/emit-automation-event";
import { percentToHundredths } from "@/lib/companies/percent-to-hundredths";
import { shareholdingTotalMessage } from "@/lib/companies/shareholding-total-message";
import { uenKey } from "@/lib/companies/uen-key";
import { assertContactExists } from "./assert-contact-exists";
import { assertOwnerIsMember } from "./assert-owner-is-member";
import { createCompanyWithPartiesSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";
import { writeChargeRow } from "./write-charge-row";
import { writeCompanyAddress } from "./write-company-address";
import { writeOfficerRow } from "./write-officer-row";
import { writeShareholderRow } from "./write-shareholder-row";
import { writePaidUpCapital } from "./write-paid-up-capital";

// Creates a company in the caller's workspace, with its registered address, paid-up capital, officers, shareholders
// and charges when given, all in one transaction (one failing row saves nothing). A UEN already used in the workspace is a conflict. The owner must be a workspace member.
export async function createCompany(ctx: Ctx, input: unknown) {
  const { registeredAddress, paidUpCapital, officers, shareholders, charges, ...data } = parseOrThrow(
    createCompanyWithPartiesSchema,
    input,
  );
  await requirePermission(ctx, "companies", "create");
  await assertOwnerIsMember(ctx, data.ownerUserId);
  for (const party of [...officers, ...shareholders]) await assertContactExists(ctx, party.contactId);
  let held = 0;
  shareholders.forEach((holder, index) => {
    if (holder.isCurrent === false) return;
    const message = shareholdingTotalMessage(held / 100, holder.percentageHeld);
    if (message) throw new ValidationError(message, { ["shareholders." + index + ".percentageHeld"]: [message] });
    held += percentToHundredths(holder.percentageHeld);
  });
  for (const charge of charges) await assertContactExists(ctx, charge.chargeHolderId);
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      // Deleted companies count too. A UEN stored with other capitals or spaces is the same UEN.
      const near = await tx.company.findMany({ where: { OR: [{ uen: { equals: data.uen, mode: "insensitive" } }, { uen: { contains: " " } }] }, select: { uen: true } });
      if (near.some((company) => uenKey(company.uen) === uenKey(data.uen))) throw new ConflictError("A company with this UEN already exists in this workspace.");
      const createData: Prisma.CompanyUncheckedCreateInput = { ...data, workspaceId: ctx.workspaceId };
      const row = await tx.company.create({ data: createData });
      await writeAudit(tx, ctx, {
        action: "COMPANY_CREATED",
        resource: "companies",
        resourceId: row.id,
        summary: "Created company " + row.name,
        after: auditJson(row),
      });
      if (registeredAddress) await writeCompanyAddress(tx, ctx, row.id, "REGISTERED_OFFICE", registeredAddress);
      if (paidUpCapital) await writePaidUpCapital(tx, ctx, row.id, paidUpCapital);
      for (const officer of officers) await writeOfficerRow(tx, ctx, { ...officer, companyId: row.id });
      for (const holder of shareholders) await writeShareholderRow(tx, ctx, { ...holder, companyId: row.id });
      for (const charge of charges) await writeChargeRow(tx, ctx, { ...charge, companyId: row.id });
      await emitAutomationEvent(tx, ctx, {
        trigger: "COMPANY_CREATED",
        eventKey: automationEventKey({ trigger: "COMPANY_CREATED", subjectId: row.id }),
        subjectId: row.id,
      });
      return toPlain(row);
    });
  } catch (err) {
    // A concurrent create can pass the check above and hit the unique index instead.
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("A company with this UEN already exists in this workspace.");
    }
    throw err;
  }
}
