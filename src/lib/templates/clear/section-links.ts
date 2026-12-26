import { clausesWithin } from "../clauses-within";
import { readResolutionPreset } from "../resolutions/read-resolution-preset";
import { pinnedSectionIds } from "./pinned-section-ids";
import { sectionNamesIn } from "./section-names-in";

type SectionRow = { id: string; name: string; contentJson: unknown; content: string };

// Tells which of these sections a text prints, by id: the ones it names, the ones inside those however deep, its standard resolutions, which are kept by id
// (DocumentTemplate.resolutionPreset), and those a Word template has pinned. content: its stored HTML. A name or an id that is not among them is left out.
export function sectionLinks(sections: readonly SectionRow[]): (contentJson: unknown, resolutionPreset: unknown, content: string) => string[] {
  const byId = new Map(sections.map((one) => [one.id, one.name]));
  const byName = new Map(sections.map((one) => [one.name, one.id]));
  const namesIn = (json: unknown, html: string) => [...sectionNamesIn(json, html), ...pinnedSectionIds(json).flatMap((id) => byId.get(id) ?? [])];
  const keysOf = new Map(sections.map((one) => [one.name, namesIn(one.contentJson, one.content)]));
  return (contentJson, resolutionPreset, content) => {
    const standard = (readResolutionPreset(resolutionPreset)?.items ?? []).flatMap((item) => (item.kind === "PARTIAL" ? (byId.get(item.partialId) ?? []) : []));
    return [...clausesWithin([...namesIn(contentJson, content), ...standard], keysOf)].flatMap((name) => byName.get(name) ?? []);
  };
}
