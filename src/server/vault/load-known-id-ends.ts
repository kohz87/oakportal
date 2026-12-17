import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The first character and last four of the ID numbers a generated document for this company may print that their shape does not give
// away (not NRIC or FIN, which maskIdText finds by itself): its officers' and shareholders' own, and every person in the contacts
// (any of them can be picked for a document). No number is read.
export async function loadKnownIdEnds(ctx: Ctx, companyId: string | null): Promise<{ prefix: string; last4: string }[]> {
  const db = getScopedDb(ctx);
  const select = { idNumberPrefix: true, idNumberLast4: true } as const;
  // A record with no type is kept: "notIn" alone would drop it.
  const recorded = {
    idNumberPrefix: { not: null },
    idNumberLast4: { not: null },
    OR: [{ identificationType: null }, { identificationType: { notIn: ["NRIC", "FIN"] as ("NRIC" | "FIN")[] } }],
  };
  const [officers, holders, contacts] = await Promise.all([
    companyId ? db.companyOfficer.findMany({ where: { companyId, ...recorded }, select }) : [],
    companyId ? db.companyShareholder.findMany({ where: { companyId, ...recorded }, select }) : [],
    db.contact.findMany({ where: { contactType: "INDIVIDUAL", ...recorded }, select }),
  ]);
  return [...officers, ...holders, ...contacts].flatMap((row) => (row.idNumberPrefix && row.idNumberLast4 ? [{ prefix: row.idNumberPrefix, last4: row.idNumberLast4 }] : []));
}
