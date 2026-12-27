import { LINK_CODE } from "../placeholder-token";
import { MISSING_NOTICE } from "./link-notice";

// Why an answer somebody typed can't be used: it holds the code of a section of the library, or reads like the notice that one is missing. Either prints as it stands, and the document could never be finalised (find-missing-notices.ts). Null when it
// holds none.
export function typedCodeProblem(answer: string): string | null {
  const code = [LINK_CODE, MISSING_NOTICE].flatMap((one) => [...answer.matchAll(one)])[0]?.[0];
  return code === undefined ? null : "“" + code.replaceAll("\u{2060}", "") + "” would print as it stands. Write the words you want instead.";
}
