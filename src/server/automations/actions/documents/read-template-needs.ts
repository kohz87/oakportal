import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { findTemplatesAskingPeople } from "@/server/generation/person-answers/find-templates-asking-people";
import { neededTemplateKeys } from "./needed-template-keys";

export interface TemplateNeeds {
  id: string;
  name: string;
  // False when the template is gone, inactive or in the recycle bin.
  found: boolean;
  keys: string[];
  // True when the template asks for answers about each person, which an automation cannot give.
  asksPeople: boolean;
}

// For each template the step names: its name, the keys it needs filled, and whether it asks about people. Reads only.
export async function readTemplateNeeds(ctx: Ctx, templateIds: readonly string[]): Promise<TemplateNeeds[]> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: { id: { in: [...templateIds] }, deletedAt: null, isActive: true },
    select: { id: true, name: true, placeholders: true, contentJson: true, category: true },
  });
  const asking = await findTemplatesAskingPeople(ctx, rows.map((row) => row.id));
  return templateIds.map((id) => {
    const row = rows.find((candidate) => candidate.id === id);
    if (!row) return { id, name: "", found: false, keys: [], asksPeople: false };
    return { id, name: row.name, found: true, keys: neededTemplateKeys(row), asksPeople: asking.has(row.id) };
  });
}
