import { namesInShort } from "../clear/names-in-short";

// Where a link stands that can't print in a section of the library (within), and the way to put it right there: the end of a sentence that says what is stopped by it. names: the sections it links.
export function strayWithinText(within: string, names: readonly string[]): string {
  const [verb, it] = names.length > 1 ? ["stand", "them"] : ["stands", "it"];
  return "in the library's section “" + within + "”, " + namesInShort(names.map((name) => "“" + name + "”")) + " " + verb + " where no section can print. Open “" + within + "” in Setup › Templates › Sections, put " + it + " on a line of " + (names.length > 1 ? "their" : "its") + " own there, or take " + it + " out.";
}
