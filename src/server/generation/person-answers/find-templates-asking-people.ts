import type { Ctx } from "@/lib/ctx/types";
import { loadTemplatePersonFields } from "./load-template-person-fields";

// The templates (among the given ones) whose Word file asks for answers about each person that must be given (a required answer, or one that
// must add up to a total). Only a person in the Generate wizard can give them, so an agent cannot use these templates.
export async function findTemplatesAskingPeople(ctx: Ctx, templateIds: readonly string[]): Promise<Set<string>> {
  const lists = await loadTemplatePersonFields(ctx, templateIds);
  return new Set(lists.filter((list) => Object.values(list.fields).some((fields) => fields.some((field) => field.required || field.totalOf !== null))).map((list) => list.id));
}
