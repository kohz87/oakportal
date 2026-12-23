import { sameJson } from "@/lib/live-doc/same-json";
import { sameShown } from "./same-shown";
import type { OpenedCompany, OpenedDocument } from "./setup-types";

type Reading = { document: OpenedDocument; lists: OpenedCompany["lists"] };

// What a new reading of a document brought that nobody on this page did: the labels of the record's values that are different, none when it is something else (a person
// of the record, a standard clause). Null when nothing did. sameAnswers: the person changed no answer in between, so any difference is not theirs.
export function whatMoved(before: Reading, now: Reading, sameAnswers: boolean): string[] | null {
  if (sameAnswers && sameShown(before.document.live, now.document.live)) return null;
  const { record } = now.document;
  const keys = Object.keys(record).filter((key) => Object.hasOwn(before.document.record, key) && before.document.record[key] !== record[key]);
  if (keys.length > 0) return [...new Set(keys.map((key) => now.document.live.state.fields[key]?.label ?? key))];
  return sameAnswers || !sameJson(before.lists, now.lists) ? [] : null;
}
