import type { ResolutionList } from "./resolution-list-schema";

// The resolutions that are on as the "##" text a Word template takes them in. It holds no fields, so only wording of its own can be written this way.
export function resolutionsToText({ subject, items }: ResolutionList): string {
  const blocks = items.flatMap((item) => (item.kind === "CUSTOM" && item.on !== false ? ["## " + item.heading.replace(/\s+/g, " ") + "\n" + item.body.replace(/^##/gm, "# #")] : []));
  // The mark that keeps a brace from being read as a field (resolutions-from-text.ts) is not needed there.
  return blocks.length === 0 ? "" : [subject.replace(/\s+/g, " "), ...blocks].filter((block) => block !== "").join("\n").replaceAll("{\u2060{", "{{");
}
