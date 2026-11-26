import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { Prisma } from "@/generated/prisma/client";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertOwnerIsMember } from "./assert-owner-is-member";
import { createCompanySchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";
import { writeCompanyAddress } from "./write-company-address";
import { writePaidUpCapital } from "./write-paid-up-capital";

// Creates a company in the caller's workspace, with its registered address and paid-up capital when given, all in
// one transaction. A UEN already used in the workspace is a conflict. The owner must be a workspace member.
export async function createCompany(ctx: Ctx, input: unknown) {
  const { registeredAddress, paidUpCapital, ...data } = parseOrThrow(createCompanySchema, input);
  await requirePermission(ctx, "companies", "create");
  await assertOwnerIsMember(ctx, data.ownerUserId);
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const existing = await tx.company.findFirst({ where: { uen: data.uen }, select: { id: true } });
      if (existing) throw new ConflictError("A company with this UEN already exists in this workspace.");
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
