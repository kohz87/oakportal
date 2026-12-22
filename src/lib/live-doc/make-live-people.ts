import { isRecord } from "@/lib/db/is-record";
import { PERSON_ID_NAMES } from "@/lib/templates/company-answers/person-detail-names";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { fieldKeySchema, personListSchema } from "@/lib/templates/sections/oak-node-schemas";
import type { LivePerson } from "./live-state-schema";

export type PersonRef = { list: string; key: string };

// The lists of the template data ("officers") as the people of a live document, with who each row of the data became. idKeys says whose
// record each row was read from, in the same order; one row's key never changes while the document lives.
export function makeLivePeople(data: Readonly<Record<string, unknown>>, idKeys: Readonly<Record<string, readonly (string | null)[]>>): { people: Record<string, LivePerson[]>; refs: Map<unknown, PersonRef> } {
  const people: Record<string, LivePerson[]> = {};
  const refs = new Map<unknown, PersonRef>();
  for (const [list, rows] of Object.entries(data)) {
    if (!Array.isArray(rows) || !personListSchema.safeParse(list).success) continue;
    people[list] = rows.filter(isRecord).map((row, i) => {
      const values = Object.entries(row).filter(([key]) => fieldKeySchema.safeParse(key).success).map(([key, value]) => [key, formatTokenValue(value) ?? ""] as const);
      const masked = values.every(([key, value]) => !(PERSON_ID_NAMES as readonly string[]).includes(key) || value === "" || isMaskedId(value));
      const key = "p" + (i + 1);
      refs.set(row, { list, key });
      return { key, idKey: masked ? (idKeys[list]?.[i] ?? null) : null, fields: Object.fromEntries(values.map(([name, value]) => [name, { value, source: "company" as const }])) };
    });
  }
  return { people, refs };
}
