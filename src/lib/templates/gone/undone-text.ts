import { recordsText } from "../clear/records-text";
import { restoredText } from "./restored-text";

// "Restored 3 templates and 4 sections", with what they print that could not come back.
export function undoneText({ templates, sections, missing = [] }: { templates: number; sections: number; missing?: string[] }): string {
  const more = restoredText({ sections: [], missing });
  return "Restored " + recordsText(templates, sections) + (more ? ". " + more : "");
}
