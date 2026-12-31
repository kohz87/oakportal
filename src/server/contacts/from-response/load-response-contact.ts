import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { getScopedDb } from "@/lib/db/scoped";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadFormQuestions } from "@/server/forms/asked/load-form-questions";
import { responseQuestions } from "@/server/forms/asked/response-questions";
import { decryptStoredSlot } from "@/server/forms/public/decrypt-stored-slot";
import { readFieldMapping } from "@/server/forms/read-field-mapping";
import { loadResponseLinks } from "@/server/forms/responses/load-response-links";
import { contactFromAnswers } from "./contact-from-answers";
import type { ResponseContact } from "./response-contact";

// What one form response gives for a new contact, the contact it is linked to already, and the ID number in clear for the server alone: it must never reach a page.
// Null when there is no such response. Needs forms:read and contacts:create.
export async function loadResponseContact(ctx: Ctx, responseId: string): Promise<{ contact: ResponseContact; linkedContactId: string | null; idNumber: string | null } | null> {
  await requirePermission(ctx, "forms", "read");
  await requirePermission(ctx, "contacts", "create");
  const db = getScopedDb(ctx);
  const response = await db.formSubmission.findFirst({ where: { id: responseId, deletedAt: null } });
  if (!response) return null;
  const [form, today, links] = await Promise.all([
    db.form.findFirst({ where: { id: response.formId }, select: { title: true } }),
    loadFormQuestions(ctx, response.formId),
    loadResponseLinks(ctx, [response]),
  ]);
  const answers = asJsonRecord(response.answers);
  const { fields, removed } = responseQuestions({ today, asked: response.askedQuestions, answers });
  const asked = [...fields, ...removed];
  const idNumber = asked.filter((field) => readFieldMapping(field) === "contact.idNumber").map((field) => decryptStoredSlot(answers[field.key])).find((value) => value !== "") ?? null;
  return {
    contact: {
      responseId: response.id,
      from: response.respondentName ? maskIdText(response.respondentName) : "No name given",
      formTitle: form?.title ?? "",
      submittedAt: response.submittedAt.toISOString(),
      ...contactFromAnswers({ fields: asked, answers, respondentName: response.respondentName, respondentEmail: response.respondentEmail, idNumber }),
    },
    linkedContactId: links.get(response.id)?.contactId ?? null,
    idNumber,
  };
}
