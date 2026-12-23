import type { DocumentTemplate } from "../../../src/generated/prisma/client";
import { readOakDocMetadata } from "../../../src/lib/templates/oak-doc/read-oak-doc-metadata";
import type { ConversionDetails } from "../../../src/lib/templates/oak-doc/to-tiptap/conversion-report-schema";
import { CONVERTER_VERSION } from "../../../src/lib/templates/oak-doc/to-tiptap/converter-version";
import { printProblems } from "./print-problems";
import { versionProblems } from "./version-problems";

// What is kept with a version, read against the Word template as it is now: why it does not show that the version may stand for that template, as codes, and what differs in plain words. Both --switch and --remove go by it.
// report is null when another converter wrote it, or it can't be read: nothing in it is believed then. A Word file that was replaced is told in any case.
export function conversionProblems(details: ConversionDetails | null, word: DocumentTemplate): { codes: string[]; differs: string[]; report: ConversionDetails | null } {
  const isOther = details !== null && details.sourceSha256 !== readOakDocMetadata(word.contentJson)?.sha256;
  const file = isOther ? ["WORD_FILE_REPLACED"] : [];
  if (!details || details.converter !== CONVERTER_VERSION) return { codes: ["MADE_BY_OLDER_CONVERTER", ...file], differs: [], report: null };
  const { codes, differs } = versionProblems(details.report);
  return { codes: [...codes, ...printProblems(details.print), ...file, ...(!isOther && details.sourceVersion !== word.version ? ["WORD_TEMPLATE_CHANGED"] : [])], differs, report: details };
}
