import { countNoun } from "@/lib/labels/count-noun";

// "52 templates and 57 sections", with the kind left out that there is none of.
export function recordsText(templates: number, sections: number): string {
  const parts = [...(templates > 0 ? [countNoun(templates, "template")] : []), ...(sections > 0 ? [countNoun(sections, "section")] : [])];
  return parts.length > 0 ? parts.join(" and ") : "nothing";
}
