import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveQuestions } from "@/lib/live-doc/live-questions";
import type { OpenedDocument } from "./setup-types";

const known = new WeakMap<LiveDocument, ReadonlySet<string>>();

// Whether a document asks this question now: in its text, to decide a section, or beside its text.
export function documentAsks({ live, asks }: Pick<OpenedDocument, "live" | "asks">, key: string): boolean {
  let keys = known.get(live);
  if (!keys) {
    const { questions, details } = liveQuestions(live);
    keys = new Set([...questions, ...details].map((one) => one.key));
    known.set(live, keys);
  }
  return keys.has(key) || asks.includes(key);
}
