import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readFieldMapping } from "@/server/forms/read-field-mapping";

// The name a proposed new contact may take. A response with no question for the contact's name is shown under the company's name
// (pickRespondent), which is not a person: then there is no name, and no new contact is proposed. A form that has had name questions
// chosen may show any answer as the name (a company's, or two joined), so there only the answer for the contact's name counts.
export async function contactNameOfResponse(
  ctx: Ctx,
  input: { formId: string | null; respondentName: string; answers: Record<string, unknown> },
): Promise<string> {
  if (!input.formId) return input.respondentName;
  const scoped = getScopedDb(ctx);
  const fields = await scoped.formField.findMany({ where: { formId: input.formId }, select: { key: true, options: true } });
  const form = await scoped.form.findFirst({ where: { id: input.formId }, select: { settings: true } });
  const answered = (target: string) =>
    fields.flatMap((field) => {
      const value = readFieldMapping(field) === target ? input.answers[field.key] : null;
      return typeof value === "string" && value.trim() !== "" ? [value.trim()] : [];
    });
  // The setting stays stored (as an empty list) once it has been cleared, and names taken from it may still be on old responses.
  if (asJsonRecord(form?.settings).respondent !== undefined) return answered("contact.fullName")[0] ?? "";
  if (answered("contact.fullName").length > 0) return input.respondentName;
  return answered("company.name").includes(input.respondentName) ? "" : input.respondentName;
}
