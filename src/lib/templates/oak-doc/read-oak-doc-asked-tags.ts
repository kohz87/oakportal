import { OAK_DOC_SCALAR_SOURCES } from "./oak-doc-scalar-sources";
import { readOakDocMetadata } from "./read-oak-doc-metadata";

// Fields only a person can answer, one per generation: "custom.<key>" fields, and the fields of a chosen director, shareholder or
// contact or a resolution that Oakportal holds no record of. The Generate wizard asks for them like a plain template's own placeholders.
// A resolution template (category RESOLUTION) is also asked for its numbered resolutions ("resolution.items"): the file's field list
// does not show that slot. Fields the system fills (company details, dates, the agreement's dates) are never asked.
const ASKED_HEADS = new Set(["custom", "selectedDirector", "selectedShareholder", "selectedContact", "resolution", "agreement"]);

export function readOakDocAskedTags(contentJson: unknown, category?: string | null): string[] {
  const tags = readOakDocMetadata(contentJson)?.fieldTags ?? [];
  const asked = tags.filter((tag) => ASKED_HEADS.has(tag.split(".")[0] ?? "") && !(tag in OAK_DOC_SCALAR_SOURCES));
  if (category === "RESOLUTION") asked.push("resolution.items");
  return [...new Set(asked)].sort();
}
