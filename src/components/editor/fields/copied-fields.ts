import { definitionsProblem } from "@/lib/templates/own-fields/definitions-problem";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";
import { readDefinitions } from "@/lib/templates/own-fields/read-definitions";

// Where copied words say what the fields made in their text are.
export const COPIED_FIELDS = "data-oak-fields";

// The fields that came with copied words. Anybody can put anything on a clipboard, so all of them are read as a text that is saved is, and one that is not right counts for none.
export function copiedFields(html: string): FieldDefinition[] {
  if (!html.includes(COPIED_FIELDS)) return [];
  // A document made this way runs nothing and loads nothing.
  const said = new DOMParser().parseFromString(html, "text/html").querySelector("[" + COPIED_FIELDS + "]")?.getAttribute(COPIED_FIELDS);
  try {
    const doc = { attrs: { fields: JSON.parse(said ?? "null") as unknown } };
    return definitionsProblem(doc) === null ? readDefinitions(doc) : [];
  } catch {
    return [];
  }
}
