import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import { questionKey } from "@/lib/templates/sections/question-key";

const LISTED = new Set(Object.values(REPEAT_ITEM_NAMES).flat());

// The key of a field somebody names in words, which no other field has: "Bank name" gives bank_name, and the next one bank_name_2. Never one that the records, a list of people or an {{#each}} fill in, and
// never a name every object has by itself ("constructor").
export function newFieldKey(words: string, taken: ReadonlySet<string>, perPerson = false): string {
  const said = (questionKey(words) ?? questionKey("field " + words) ?? "field").slice(0, 80).replace(/_+$/, "");
  const start = said in Object.prototype || (!perPerson && (isCompanyDerivedKey(said) || LISTED.has(said))) ? said + "_field" : said;
  const key = (count: number) => (perPerson ? "item." : "") + start + (count > 1 ? "_" + count : "");
  let count = 1;
  while (taken.has(key(count))) count += 1;
  return key(count);
}
