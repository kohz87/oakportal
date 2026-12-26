import { namesInShort } from "../clear/names-in-short";

/** A section a document cannot be printed without, and why it is missing: in the recycle bin, not there at all (then its name is its reference name), or without text Oakportal can print. */
export type MissingSection = { name: string; why: "bin" | "gone" | "text" };

const WHY: Record<MissingSection["why"], [one: string, many: string, then: string]> = {
  bin: ["is in the recycle bin", "are in the recycle bin", "Restore it there, or take it out of the template."],
  gone: ["is not there any more", "are not there any more", "Take it out of the template."],
  text: ["has no text that can be printed", "have no text that can be printed", "Write it again in Setup › Sections."],
};

// "ZZ Letter cannot be made: its section “ZZ Footer” is in the recycle bin. Restore it there, or take it out of the template." One sentence for each reason.
export function missingSectionsText(template: string, missing: readonly MissingSection[]): string {
  return (["bin", "gone", "text"] as const)
    .flatMap((why) => {
      const names = missing.filter((one) => one.why === why).map((one) => "“" + one.name + "”");
      if (names.length === 0) return [];
      const [one, many, then] = WHY[why];
      const several = names.length > 1;
      return [template + " cannot be made: its section" + (several ? "s " : " ") + namesInShort(names) + " " + (several ? many : one) + ". " + (several ? then.replace(/\bit\b/g, "them") : then)];
    })
    .join(" ");
}
