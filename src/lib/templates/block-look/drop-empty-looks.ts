import { isRecord } from "@/lib/db/is-record";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import { BLOCK_LOOK_KINDS } from "./block-look-kinds";

// Stored JSON without the empty look (null) an editor writes on every paragraph, table and cell, so a text nobody gave one is stored as it always was. The same goes for
// the posts, the full stop and the heading of a section that has none, and the place of a signature block. What is given is not touched.
export function dropEmptyLooks<T>(json: T): T {
  if (Array.isArray(json)) return json.map((one: unknown) => dropEmptyLooks(one)) as T;
  if (!isRecord(json)) return json;
  const entries = Object.entries(json).flatMap(([name, value]): [string, unknown][] => {
    const unset = typeof json.type !== "string" ? [] : json.type === OAK_SECTION ? ["posts", "numberStop", "partOf"] : json.type === "oakSignature" ? ["place"] : Object.hasOwn(BLOCK_LOOK_KINDS, json.type) ? ["look"] : [];
    if (name !== "attrs" || !isRecord(value) || !unset.some((own) => value[own] === null)) return [[name, dropEmptyLooks(value)]];
    const rest = Object.entries(value).filter(([own, given]) => !unset.includes(own) || given !== null);
    return rest.length > 0 ? [[name, Object.fromEntries(rest)]] : [];
  });
  return Object.fromEntries(entries) as T;
}
