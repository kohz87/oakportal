import { CODE_WORDS } from "./convert-code-words";
import type { ConvertEntry } from "./convert-report-types";
import { printResultText } from "./print-result-text";

// One template of the report as printed: its ids, what became of it, and why, in plain words. The words of the template itself are on the page it
// points to, never here.
export function reportEntryText({ wordTemplateId, madeTemplateId, outcome, codes, differs, warnings, print }: ConvertEntry, place: string): string {
  const say = (code: string) => code + (CODE_WORDS[code] ? ": " + CODE_WORDS[code] : "");
  const approved = outcome === "SWITCHED" && codes.length > 0;
  return [
    place + "  " + outcome + "  Word template " + wordTemplateId + (madeTemplateId ? ", version " + madeTemplateId : ""),
    ...(approved ? ["    Approved by a person although:"] : []),
    ...codes.map((code) => "    " + say(code)),
    ...differs.map((one) => "      - " + one),
    ...warnings.map((code) => "    Note: " + say(code)),
    ...(print ? printResultText(print).map((line) => "    " + line) : []),
    ...(differs.length > 0 && madeTemplateId && ["HELD", "CONVERTED"].includes(outcome) ? ["    The words themselves: /setup/templates/" + madeTemplateId + "/convert"] : []),
  ].join("\n");
}
