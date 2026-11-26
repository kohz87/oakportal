import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { createDocumentRequest } from "../../../src/server/requests/create-document-request";
import { sendDocumentRequest } from "../../../src/server/requests/send-document-request";

const KOPI_LANE_UEN = "201812345K";

// One open document request for Kopi Lane Holdings, created and sent through the real services (the mail goes to the
// outbox). Skipped when the company already has a request.
export async function seedDocumentRequest(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<void> {
  const company = await db.company.findFirst({ where: { workspaceId, uen: KOPI_LANE_UEN, deletedAt: null }, select: { id: true } });
  if (!company) throw new Error("Seed bug: Kopi Lane is missing; seed the companies first");
  if ((await db.clientRequest.count({ where: { workspaceId, companyId: company.id } })) > 0) return;
  const contacts = await db.contact.findMany({ where: { workspaceId, fullName: { in: ["Ahmad Rahman", "Joyce Lee"] } }, select: { id: true } });
  const created = await createDocumentRequest(ctx, {
    companyId: company.id,
    message: "Hi, please send these so we can close the year-end books. A phone photo is fine.",
    dueDate: "2026-12-15",
    reminderIntervalDays: 3,
    recipientContactIds: contacts.map((contact) => contact.id),
    items: ["Bank statements for the last quarter", "Sales ledger", "Supplier invoices over S$5,000"],
  });
  await sendDocumentRequest(ctx, created.id);
}
