import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import type { PickedLists } from "@/lib/templates/party/part-old-picks";
import { itemPeople } from "../person-answers/item-people";
import { itemPersonAnswers } from "../person-answers/item-person-answers";
import { loadOldPicks } from "./load-old-picks";

// Who was picked for one document of a batch and what was answered about them, from its configuration; people is null as in itemPeople. One started before each record had a key of its own (peopleBy) prints the people it did.
export async function loadItemPicks(ctx: Ctx, companyId: string, configuration: unknown): Promise<{ people: PickedLists["people"] | null; personAnswers: PickedLists["personAnswers"] }> {
  const [people, personAnswers] = [itemPeople(configuration), itemPersonAnswers(configuration)];
  if (people === null || (isRecord(configuration) && configuration.peopleBy === "record")) return { people, personAnswers };
  return loadOldPicks(ctx, companyId, { people, personAnswers });
}
