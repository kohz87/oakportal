import type { Ctx } from "@/lib/ctx/types";
import { hideContactFields } from "@/lib/live-doc/hide-contact-fields";
import { liveListName } from "@/lib/live-doc/people/live-list-name";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { hasPermission } from "@/lib/permissions/has-permission";
import { hidesEmptyDetails } from "@/lib/templates/empty-details/hides-empty-details";
import { personKeySchema, personListSchema } from "@/lib/templates/sections/oak-node-schemas";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadLivePeople } from "../live/load-live-people";
import { loadSetupTemplates, setupRefSchema } from "./load-setup-templates";

const inputSchema = setupRefSchema.extend({ templateId: setupRefSchema.shape.companyId, list: personListSchema, person: personKeySchema });

// One person to add to a list of a document that is not made yet, as the document will keep them (loadLivePeople). Nothing is saved.
export async function pickSetupPeople(ctx: Ctx, input: unknown): Promise<LivePerson[]> {
  const { templateId, list, person, ...ref } = parseOrThrow(inputSchema, input);
  const { templates } = await loadSetupTemplates(ctx, ref);
  const template = templates.find((one) => one.id === templateId);
  const patterns = (template?.sections ?? []).filter(({ attrs }) => liveListName(attrs) === list);
  const people = await loadLivePeople(ctx, { companyId: ref.companyId, patterns, detailsNeeded: hidesEmptyDetails(template?.contentJson), keys: [person] });
  return (await hasPermission(ctx, "contacts", "read")) ? people : people.map(hideContactFields);
}
