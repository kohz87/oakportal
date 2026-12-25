import { literalText } from "@/lib/templates/resolutions/literal-text";
import type { ResolutionItem } from "@/lib/templates/resolutions/resolution-list-schema";
import { blockText } from "@/lib/templates/block-text";
import { listFieldNodes } from "./list-field-nodes";
import type { LiveDocument } from "./live-document";
import { typedResolutionCopies } from "./typed-resolution-copies";
import { writeOutFields } from "./write-out-fields";

// What somebody wrote in the blank resolution that stands in a document without any, as an item of its list; null while nothing is written there. Its words stay as they stand when
// the item is in the list (carry-typed-resolutions.ts).
export function blankResolution(live: LiveDocument): ResolutionItem | null {
  const one = typedResolutionCopies(live).find(({ edited }) => edited);
  if (!one) return null;
  const values = Object.fromEntries(Object.entries(one.person.fields).map(([key, { value }]) => [key, value]));
  const text = (one.copy.content ?? []).map((block) => writeOutFields(block, values).map(blockText).join("").trim());
  const at = (one.pattern.content ?? []).findIndex((block) => listFieldNodes(block).some((field) => field.attrs!.key === "resolution.heading") && !listFieldNodes(block).some((field) => field.attrs!.key === "resolution.wording"));
  const [heading, body] = [text[at] ?? "", text.filter((line, i) => i !== at && line !== "").join("\n\n")];
  return heading === "" && body === "" ? null : { id: "typed-" + one.person.key, kind: "CUSTOM", heading: literalText(heading.replace(/\s+/g, " ").slice(0, 5000)), body: literalText(body.slice(0, 19_000)) };
}
