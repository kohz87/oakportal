import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { acraUenForms } from "@/server/acra/acra-uen-forms";
import { hasAcraData } from "@/server/acra/has-acra-data";

export type CompanyVerification = {
  /** The ACRA record with the company's UEN: ACRA's own status, its two filing dates as stored (YYYY-MM-DD, or "na") and the date its data is from. Null when there is none. */
  acra: { entityStatus: string; dataAsOf: string; accountDueDate?: string | null; annualReturnDate?: string | null } | null;
  /** The latest BizFile whose changes were saved to this company; null when none was. */
  bizfile: { at: Date } | null;
  /** False when the person may not read that source, so "no match" would be a guess. */
  checked: { acra: boolean; bizfile: boolean };
  /** True only when the person may read ACRA and Oakportal holds no ACRA data. */
  acraEmpty?: boolean;
};

// Where a company's details are backed by data: an ACRA record with the same UEN, or a BizFile import saved to the company.
// A company typed in by hand has neither. A source the person may not read is not looked up and is marked as not checked.
// The caller has already checked companies:read.
export async function loadCompanyVerification(ctx: Ctx, company: { id: string; uen: string }): Promise<CompanyVerification> {
  const db = getScopedDb(ctx);
  const [canAcra, canIntake] = await Promise.all([hasPermission(ctx, "acra", "read"), hasPermission(ctx, "intake", "read")]);
  const [acra, bizfile] = await Promise.all([
    // The sync matches UENs without case or spaces around them; so does this, and the exact match still uses the UEN index.
    canAcra ? db.acraEntity.findFirst({ where: { uen: { in: acraUenForms(company.uen) } }, select: { entityStatus: true, dataAsOf: true, accountDueDate: true, annualReturnDate: true } }) : null,
    canIntake
      ? db.proposal.findFirst({
          where: { companyId: company.id, sourceKind: "BIZFILE", status: { in: ["APPLIED", "PARTIAL"] } },
          orderBy: [{ decidedAt: "desc" }, { createdAt: "desc" }],
          select: { decidedAt: true, createdAt: true },
        })
      : null,
  ]);
  const acraEmpty = canAcra && !acra && !(await hasAcraData(ctx));
  return {
    acra: acra ? { entityStatus: acra.entityStatus, dataAsOf: acra.dataAsOf, accountDueDate: acra.accountDueDate, annualReturnDate: acra.annualReturnDate } : null,
    bizfile: bizfile ? { at: bizfile.decidedAt ?? bizfile.createdAt } : null,
    checked: { acra: canAcra, bizfile: canIntake },
    ...(acraEmpty ? { acraEmpty: true } : {}),
  };
}
