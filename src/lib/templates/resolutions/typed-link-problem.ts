import { MISSING_NOTICE } from "@/lib/templates/gone/link-notice";
import { LINK_CODE } from "@/lib/templates/placeholder-token";

// Why a text somebody gave as an answer can't be printed: it holds the code of a section of the library, which is only text there (literal-text.ts), or reads like the notice that one is missing, and would print as it stands. Null when it holds none.
export function typedLinkProblem(text: string): string | null {
  const code = [...text.matchAll(LINK_CODE)].find(([one]) => !one.startsWith("{{"))?.[0] ?? [...text.matchAll(MISSING_NOTICE)][0]?.[0];
  return code === undefined ? null : "It holds “" + code.replaceAll("\u{2060}", "") + "”, which would print as it stands. Take it out, and add the section from the library instead.";
}
