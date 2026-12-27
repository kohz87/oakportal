import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { GonePerson } from "@/lib/templates/agreement/gone-people-text";
import { listGonePeople } from "./list-gone-people";
import { listOfficerChoices, type OfficerChoice } from "./list-officer-choices";
import { namesOfAgreementPeople } from "./names-of-agreement-people";
import type { AgreementView } from "./to-agreement-view";

export type PersonChoice = OfficerChoice & { ticked: boolean };

// Whom to choose from on the agreement page when somebody is gone. gone: who. representatives and signers: the people in office, then those the agreement has from the contacts, then whoever is gone; the ones it names are ticked.
export type ReplaceChoices = { gone: GonePerson[]; representatives: PersonChoice[]; signers: PersonChoice[]; canPickContacts: boolean };

// Null when everybody the agreement names is still there: then there is nobody to choose again.
export async function loadReplaceChoices(ctx: Ctx, view: Pick<AgreementView, "primaryCompanyId" | "representatives" | "signerOfficerIds">): Promise<ReplaceChoices | null> {
  const gone = await listGonePeople(ctx, view.primaryCompanyId, { representatives: view.representatives, signerIds: view.signerOfficerIds });
  if (gone.length === 0) return null;
  const choices = async (ids: readonly string[]): Promise<PersonChoice[]> => {
    const officers = await listOfficerChoices(ctx, view.primaryCompanyId, ids);
    const isGone = (id: string) => gone.some((one) => one.id === id);
    const contacts = await Promise.all(ids.filter((id) => id.startsWith("contact:") && !isGone(id)).map(async (id) => ({ id, name: (await namesOfAgreementPeople(ctx, [id]))[0] ?? "", role: "from the contacts" })));
    const left = gone.filter(({ id }) => ids.includes(id)).map(({ id, name }) => ({ id, name, role: id.startsWith("contact:") ? "not in the contacts any more" : "not in office any more" }));
    return [...officers.map((one) => ({ ...one, ticked: ids.includes(one.id) })), ...[...contacts, ...left].map((one) => ({ ...one, key: one.id, ticked: true }))];
  };
  const [representatives, signers] = await Promise.all([choices(view.representatives.map(({ id }) => id)), choices(view.signerOfficerIds)]);
  return { gone, representatives, signers, canPickContacts: await hasPermission(ctx, "contacts", "read") };
}
