import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readFieldMapping } from "@/server/forms/read-field-mapping";

// The name a proposed new contact may take. A response with no question for the contact's name is shown under the company's name
// (pickRespondent), which is not a person: then there is no name, and no new contact is proposed.
export async function contactNameOfResponse(
  ctx: Ctx,
  input: { formId: string | null; respondentName: string; answers: Record<string, unknown> },
): Promise<string> {
  if (!input.formId) return input.respondentName;
  const fields = await getScopedDb(ctx).formField.findMany({ where: { formId: input.formId }, select: { key: true, options: true } });
  const answered = (target: string) =>
    fields.flatMap((field) => {
      const value = readFieldMapping(field) === target ? input.answers[field.key] : null;
      return typeof value === "string" && value.trim() !== "" ? [value.trim()] : [];
    });
  if (answered("contact.fullName").length > 0) return input.respondentName;
  return answered("company.name").includes(input.respondentName) ? "" : input.respondentName;
}
