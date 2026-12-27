import type { ScopedTx } from "@/lib/db/scoped-types";
import { listCodeAnswers } from "@/lib/live-doc/list-code-answers";
import { liveStateSchema } from "@/lib/live-doc/live-state-schema";
import { namesInShort } from "@/lib/templates/clear/names-in-short";
import { findMissingNotices } from "@/lib/templates/gone/find-missing-notices";

// Why a made document may not go to anybody: its text says that a section is missing, or holds the code of one, as some made before that was refused do. It says where that stands: in the answer to a question, by its name, or in the words. Null when there is none.
export async function missingNoticeProblem(db: Pick<ScopedTx, "templatePartial">, document: { title: string; content: string; liveState?: unknown }): Promise<string | null> {
  const notices = findMissingNotices(document.content);
  if (notices.length === 0) return null;
  // Its answers are read only now: hardly any document has a notice.
  const state = document.liveState ? liveStateSchema.safeParse(document.liveState).data : undefined;
  const plain = (text: string) => text.replaceAll("\u{2060}", "").replace(/\s+/g, " ");
  const answer = state && listCodeAnswers(state).flatMap(({ label, value }) => notices.filter(({ text }) => plain(value).includes(plain(text))).map(({ text }) => ({ label, text })))[0];
  if (answer) return "The answer to “" + answer.label + "” in " + document.title + " says “" + answer.text + "”, which would print as it stands. Change it in the answer.";
  const keys = notices.map(({ key }) => key);
  const rows = await db.templatePartial.findMany({ where: { name: { in: keys } }, select: { name: true, displayName: true } });
  const names = keys.map((key) => "“" + (rows.find((one) => one.name === key)?.displayName ?? (key || "without a name")) + "”");
  const { text, after } = notices[0]!;
  const how = after === undefined ? " missing" : " not printed";
  return namesInShort(names) + (keys.length > 1 ? " were" : " was") + how + " when " + document.title + " was made: its text says “" + text + "”" + (after ? " after “" + after + "”" : "") + ". Write the wording in its place, or make the document again.";
}
