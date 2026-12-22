import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import { requirePermission } from "@/lib/permissions/require-permission";
import { findAnswerPerson } from "../sources/find-answer-person";
import { loadCompanyPeople } from "../sources/load-company-people";

// The browser says whose a masked ID number is, and the full one is printed from that. So a new owner is taken only for a detail of a person
// question, and only when it is a person this question may pick for this company, with exactly the masked number their record has.
export async function assertLiveIdOwners(ctx: Ctx, input: { before: LiveDocument; after: LiveDocument; companyId: string | null }): Promise<void> {
  const { before, after, companyId } = input;
  const claimed = after.state.fieldOrder.filter((key) => {
    const [now, old] = [after.state.fields[key]!, before.state.fields[key]!];
    return now.idKey !== null && (now.idKey !== old.idKey || now.value !== old.value);
  });
  if (claimed.length === 0) return;
  const refusal = new ValidationError("An ID number here does not belong to a person of this company. Pick the person again.");
  const { questions } = splitCompanyQuestions(liveFieldSpecs(after.state));
  if (!companyId) throw refusal;
  const { people } = await loadCompanyPeople(ctx, companyId);
  for (const key of claimed) {
    const field = after.state.fields[key]!;
    const question = questions.find((one) => one.type === "person" && one.details.some((detail) => detail.key === key));
    if (question?.type !== "person") throw refusal;
    // The person's own key in the lists may be their contact while their number is on their post, so each one listed is looked at.
    const listed = people.map((one) => one.key);
    let owned = false;
    for (const personKey of new Set([...listed, field.idKey!])) {
      const found = await findAnswerPerson(ctx, { question, key: personKey, people }).catch(() => null);
      if (found?.person.idKey !== field.idKey || found.person.identificationNumber !== field.value) continue;
      if (found.outside) await requirePermission(ctx, "contacts", "read");
      owned = true;
      break;
    }
    if (!owned) throw refusal;
  }
}
