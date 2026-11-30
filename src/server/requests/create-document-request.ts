import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { generateRequestToken } from "./generate-request-token";
import { hashRequestToken } from "./hash-request-token";
import { REQUEST_RESOURCE } from "./request-resource";
import { requestExpiresAt } from "./request-expiry";
import { resolveRequestRecipients } from "./resolve-request-recipients";
import { createDocumentRequestSchema } from "./schemas";
import { uniqueText } from "./unique-text";

// Creates a draft document request for a company, with its recipients and checklist, in one transaction.
// The draft is not sent yet (sentAt stays null). The link token is stored hashed for lookup and encrypted for staff.
export async function createDocumentRequest(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertPersonOrAgentAct(ctx, "send_document_request", "Agents cannot change vault documents directly.");
  const data = parseOrThrow(createDocumentRequestSchema, input);
  const userId = ctx.userId;
  if (!userId) throw new PermissionError("Sign in to request documents.");
  await requirePermission(ctx, REQUEST_RESOURCE, "create");
  const scoped = getScopedDb(ctx);
  const company = await scoped.company.findFirst({
    where: { id: data.companyId, deletedAt: null },
    select: { id: true, name: true },
  });
  if (!company) throw new NotFoundError("Company not found.");
  const recipients = await resolveRequestRecipients(ctx, company.id, uniqueText(data.recipientContactIds));
  const items = uniqueText(data.items);
  const id = newId();
  const token = generateRequestToken();
  const reminders = data.reminderIntervalDays > 0;
  return scoped.$transaction(async (tx) => {
    await tx.clientRequest.create({
      data: {
        id,
        workspaceId: ctx.workspaceId,
        companyId: company.id,
        title: "Documents for " + company.name,
        message: data.message,
        dueDate: data.dueDate ?? null,
        expiresAt: requestExpiresAt(data.dueDate ?? null, new Date()),
        status: "REQUEST_PENDING",
        publicTokenHash: hashRequestToken(token),
        publicTokenEncrypted: encryptText(token),
        remindersEnabled: reminders,
        reminderIntervalDays: reminders ? data.reminderIntervalDays : 3,
        createdById: userId,
      },
    });
    await tx.documentRequestRecipient.createMany({
      data: recipients.map((recipient) => ({
        id: newId(),
        workspaceId: ctx.workspaceId,
        requestId: id,
        contactId: recipient.contactId,
        name: recipient.name,
        email: recipient.email,
      })),
    });
    await tx.documentRequestItem.createMany({
      data: items.map((title, index) => ({
        id: newId(),
        workspaceId: ctx.workspaceId,
        requestId: id,
        displayOrder: index + 1,
        title,
      })),
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_REQUEST_CREATED",
      resource: REQUEST_RESOURCE,
      resourceId: id,
      summary: "Drafted a document request for " + company.name + " with " + items.length + " item(s)",
    });
    return { id };
  });
}
