import { parseResolutionItems } from "@/lib/templates/oak-doc/parse-resolution-items";

// The subject line above the first resolution in the text typed for the resolutions, or undefined when there is none.
export function subjectLineOf(data: Readonly<Record<string, unknown>>): string | undefined {
  const typed = data["resolution.items"];
  if (typeof typed !== "string") return undefined;
  const { subject, sections } = parseResolutionItems(typed);
  return sections.length > 0 && subject !== "" ? subject : undefined;
}
