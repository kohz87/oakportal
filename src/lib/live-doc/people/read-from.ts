import type { LivePerson } from "@/lib/live-doc/live-state-schema";

const RECORD = /^(officer|shareholder):/;
const KEY = /^(contact|officer|shareholder):/;

// The post or holding a document read somebody from, when their key names another one: a key from before may stand for several records of one name. Null when the key itself says it, or names no record.
export function readFrom({ key, idKey, other }: Pick<LivePerson, "key" | "idKey" | "other">): string | null {
  return !other && KEY.test(key) && idKey !== null && RECORD.test(idKey) && idKey !== key ? idKey : null;
}
