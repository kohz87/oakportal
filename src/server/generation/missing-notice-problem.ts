import type { ScopedTx } from "@/lib/db/scoped-types";
import { namesInShort } from "@/lib/templates/clear/names-in-short";
import { findMissingNotices } from "@/lib/templates/gone/find-missing-notices";

// Why a made document may not go to anybody: its text says that a section is missing, as some made before that was refused do. Null when it does not.
export async function missingNoticeProblem(db: Pick<ScopedTx, "templatePartial">, document: { title: string; content: string }): Promise<string | null> {
  const notices = findMissingNotices(document.content);
  if (notices.length === 0) return null;
  const keys = notices.map(({ key }) => key);
  const rows = await db.templatePartial.findMany({ where: { name: { in: keys } }, select: { name: true, displayName: true } });
  const names = keys.map((key) => "“" + (rows.find((one) => one.name === key)?.displayName ?? key) + "”");
  return namesInShort(names) + (keys.length > 1 ? " were" : " was") + " missing when " + document.title + " was made: its text says “" + notices[0]!.text + "”. Write the wording in its place, or make the document again.";
}
