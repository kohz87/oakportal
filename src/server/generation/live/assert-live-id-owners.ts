import { maskIdValue } from "@/lib/crypto/id-number/mask-id-value";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { isTypedIdKey } from "@/lib/live-doc/is-typed-id-key";
import { listOwnIds } from "@/lib/live-doc/list-own-ids";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import type { TypedIds } from "@/lib/live-doc/mask-typed-ids";
import { requirePermission } from "@/lib/permissions/require-permission";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { findAnswerPerson } from "../sources/find-answer-person";
import { loadCompanyPeople } from "../sources/load-company-people";

// The browser says whose a masked ID number is, and the full one is printed from that. So a new owner is taken only for a detail of a person
// question, and only when it is a person this question may pick for this company, with exactly the masked number their record has. Somebody
// who left the company's list since they were picked is refused by name. A number typed for this document must be one kept for it (typedIds),
// and one typed now must be whole.
export async function assertLiveIdOwners(ctx: Ctx, input: { before: LiveDocument; after: LiveDocument; companyId: string | null; typedIds: TypedIds }): Promise<void> {
  const { before, after, companyId, typedIds } = input;
  const refusal = new ValidationError("An ID number here does not belong to a person of this company. Pick the person again.");
  const old = new Map(listOwnIds(before.state).map((one) => [JSON.stringify(one.attrs), one]));
  for (const { attrs, value, idKey } of listOwnIds(after.state)) {
    const was = old.get(JSON.stringify(attrs));
    if (value === "" || (was?.value === value && was.idKey === idKey)) continue;
    if (idKey === null && value.includes("•")) throw new ValidationError("Type the whole ID number: the dots only stand for the part that is not shown.");
    if (idKey && isTypedIdKey(idKey) && !(Object.hasOwn(typedIds, idKey) && maskIdValue(typedIds[idKey]!) === value)) throw refusal;
  }
  const claimed = after.state.fieldOrder.filter((key) => {
    const [now, then] = [after.state.fields[key]!, before.state.fields[key]!];
    return now.idKey !== null && !isTypedIdKey(now.idKey) && (now.idKey !== then.idKey || now.value !== then.value);
  });
  if (claimed.length === 0) return;
  const { questions } = splitCompanyQuestions(liveFieldSpecs(after.state));
  if (!companyId) throw refusal;
  const company = await loadCompanyPeople(ctx, companyId);
  for (const key of claimed) {
    const field = after.state.fields[key]!;
    const idKey = field.idKey!;
    const question = questions.find((one) => one.type === "person" && one.details.some((detail) => detail.key === key));
    if (question?.type !== "person") throw refusal;
    // The person's own key in the lists may be their contact while their number is on their post, so each one listed is looked at.
    const answers = [
      ...company.people.map((one) => ({ person: one.key, origin: "listed" as const })),
      { person: idKey, origin: field.source === "contact" ? ("other" as const) : ("listed" as const) },
    ];
    let owned = false;
    let gone = refusal;
    for (const answer of answers) {
      const found = await findAnswerPerson(ctx, { question, answer, company, since: new Date(0), place: "In the document" }).catch((err: unknown) => {
        if (!(err instanceof ValidationError)) throw err;
        gone = err;
        return null;
      });
      if (found?.person.idKey !== idKey || found.person.identificationNumber !== field.value) continue;
      if (found.contactsNeeded) await requirePermission(ctx, "contacts", "read");
      owned = true;
      break;
    }
    if (!owned) throw gone;
  }
}
