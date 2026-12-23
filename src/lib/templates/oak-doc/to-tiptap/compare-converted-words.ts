import { AppError } from "@/lib/errors";
import { diffWords } from "@/lib/diff/diff-words";
import { fillOakDoc } from "@/lib/templates/oak-doc/fill-oak-doc";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { readZipPart } from "@/lib/templates/oak-doc/read-zip-part";
import { conditionCases } from "./condition-cases";
import type { WordComparison } from "./conversion-report-schema";
import type { ConvertedOakDoc } from "./convert-oak-doc";
import { cutText } from "./cut-text";
import { plainWords } from "./plain-words";
import { prepareWordCopy } from "./prepare-word-copy";
import { printConvertedWords } from "./print-converted-words";
import { readFilledWords } from "./read-filled-words";
import { repeatOfTag } from "./repeat-of-tag";
import { sampleFill } from "./sample-fill";

const MAX_DIFFERENCES = 20;

// Fills the Word template and the converted one with the same made-up answers, once for each way its conditions can go with one, two and three people in a post it repeats for and with a subject line above the resolutions and without, and compares the
// words they print, in order, capitals and dates as they print. untested says how many conditions there were too many to try. Run on every conversion. A Word file that cannot be filled at all is said so, not passed off as the same.
export async function compareConvertedWords(bytes: Uint8Array, converted: ConvertedOakDoc): Promise<WordComparison> {
  const copy = await prepareWordCopy(bytes);
  const { cases, untested } = conditionCases(copy.conditions, copy.tags.some((tag) => repeatOfTag(tag)?.kind === "officers"), copy.tags.includes("resolution.items"));
  const differences: WordComparison["differences"] = [];
  let same = true;
  for (const one of cases) {
    const { fill, data } = sampleFill(copy, converted.fields, one);
    let word: string;
    try {
      const filled = await fillOakDoc(copy.bytes, fill);
      const zip = await openDocxZip(filled.bytes);
      word = plainWords(readFilledWords((await readZipPart(zip, "word/document.xml")) ?? "", await readZipPart(zip, "word/styles.xml")));
    } catch (err) {
      if (!(err instanceof AppError)) throw err;
      return { ran: false, problem: err.message, cases: 0, untested, same: false, differences: [] };
    }
    const oakportal = plainWords(printConvertedWords(converted, data, fill.items));
    if (word === oakportal) continue;
    same = false;
    const parts = diffWords(word, oakportal);
    parts.forEach((part, index) => {
      if (part.kind === "same" || (part.kind === "added" && parts[index - 1]?.kind === "removed")) return;
      const text = cutText(part.text.trim(), 200);
      const next = parts[index + 1];
      const change = part.kind === "added" ? { word: "", oakportal: text } : { word: text, oakportal: next?.kind === "added" ? cutText(next.text.trim(), 200) : "" };
      if (differences.length < MAX_DIFFERENCES && !differences.some((other) => other.word === change.word && other.oakportal === change.oakportal)) differences.push({ when: one.when, ...change });
    });
  }
  return { ran: true, problem: null, cases: cases.length, untested, same, differences };
}
