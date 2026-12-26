import { namesInShort } from "@/lib/templates/clear/names-in-short";
import type { SectionAddStop } from "./section-add-stop";

const WHY: Record<SectionAddStop, [one: string, many: string, then: string]> = {
  word: ["is still a Word file", "are still Word files", "Convert it in Setup › Templates › Sections first."],
  older: ["holds only text from before the editor", "hold only text from before the editor", "Open it in Setup › Templates › Sections and publish it first."],
  empty: ["has no words yet", "have no words yet", "Open it in Setup › Templates › Sections and publish it first."],
  signed: ["is a scope of work with a signature block, which nobody could sign", "are scopes of work with a signature block, which nobody could sign", "Take the block out in Setup › Templates › Sections first."],
};

// Which sections of the library can't be added yet, by name, and what to do about it: a sentence or two for each reason, "" when all can.
export function notAddableText(sections: readonly { label: string; stop?: SectionAddStop }[]): string {
  return (["word", "older", "empty", "signed"] as const)
    .flatMap((why) => {
      const names = sections.filter((one) => one.stop === why).map((one) => "“" + one.label + "”");
      if (names.length === 0) return [];
      const [one, many, then] = WHY[why];
      return [namesInShort(names) + " " + (names.length > 1 ? many : one) + ". " + (names.length > 1 ? then.replace(/\bit\b/g, "them") : then)];
    })
    .join(" ");
}
