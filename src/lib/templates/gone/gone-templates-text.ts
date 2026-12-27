import { countNoun } from "@/lib/labels/count-noun";
import { namesInShort } from "../clear/names-in-short";

/** A template that cannot be used to make a document any more, and why: in the recycle bin, turned off, still without a text, or not there at all (then it has no name). */
export type GoneTemplate = { id: string; name: string | null; why: "bin" | "off" | "empty" | "gone" };

export const GONE_WHY = { bin: "in the recycle bin", off: "turned off", empty: "still empty", gone: "not there any more" };

// "ZZ Letter is in the recycle bin." "ZZ Letter and ZZ Notice are turned off." One sentence for each reason; "" when there is none.
export function goneTemplatesText(gone: readonly GoneTemplate[]): string {
  return (["bin", "off", "empty", "gone"] as const)
    .flatMap((why) => {
      const these = gone.filter((one) => one.why === why);
      if (these.length === 0) return [];
      const who = why === "gone" ? (these.length === 1 ? "A template" : countNoun(these.length, "template")) : namesInShort(these.map((one) => one.name ?? "A template"));
      return [who + (these.length === 1 ? " is " : " are ") + GONE_WHY[why] + "."];
    })
    .join(" ");
}
