import { AppError } from "@/lib/errors";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { compareConvertedWords } from "@/lib/templates/oak-doc/to-tiptap/compare-converted-words";
import { convertOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";

// The report of what each file uses and what converting it would find: one line a file, by number, then how many files have each report code
// and each control tag. Tags are the names of controls; one that is not a plain name is shown as "(other)", as it could hold wording.
export async function surveyWordTemplates(files: readonly (() => Promise<Uint8Array>)[]): Promise<string> {
  const codes = new Map<string, number>();
  const tags = new Map<string, number>();
  const count = (into: Map<string, number>, names: Iterable<string>) => {
    for (const name of new Set(names)) into.set(name, (into.get(name) ?? 0) + 1);
  };
  const lines: string[] = [];
  let same = 0;
  for (const [index, read] of files.entries()) {
    try {
      const bytes = new Uint8Array(await read());
      count(tags, (await scanOakDocFile(bytes)).controlTags.map((tag) => (/^[\w.:+-]{1,80}$/.test(tag) ? tag.replace(/^(oakdoc\.(?:condition|partial))[.:].*$/, "$1") : "(other)")));
      let id = 0;
      const made = await convertOakDoc(bytes, () => "s" + ++id);
      const words = await compareConvertedWords(bytes, made);
      if (words.same) same += 1;
      count(codes, made.notes.map((note) => note.part + " " + note.code));
      const part = (name: string) => made.notes.filter((note) => note.part === name).length;
      lines.push("File " + (index + 1) + ": " + made.fields.length + " fields, " + id + " sections, " + part("changed") + " changed, " + part("missing") + " missing, words " + (!words.ran ? "not compared" : words.same ? "same" : "differ in " + words.differences.length + " places"));
    } catch (err) {
      if (!(err instanceof AppError)) throw err;
      count(codes, ["not readable"]);
      lines.push("File " + (index + 1) + ": could not be read");
    }
  }
  const table = (title: string, from: Map<string, number>) => ["", title, ...[...from].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, files]) => "  " + files + "  " + name)];
  return [...lines, "", files.length + " files, " + same + " print the same words after converting.", ...table("Files with each kind of note:", codes), ...table("Files with each control tag:", tags)].join("\n");
}
