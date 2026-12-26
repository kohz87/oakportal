import { clausesWithin } from "../clauses-within";
import { isTiptapNode } from "../is-tiptap-node";
import { readResolutionPreset } from "../resolutions/read-resolution-preset";
import { templatePartialKeys } from "../template-partial-keys";

type SectionRow = { id: string; name: string; contentJson: unknown };

// Tells which of these sections a text prints, by id: the ones it names, the ones inside those however deep, and its standard resolutions, which are kept by id
// (DocumentTemplate.resolutionPreset). A name that is not among them is left out.
export function sectionLinks(sections: readonly SectionRow[]): (contentJson: unknown, resolutionPreset?: unknown) => string[] {
  const keys = (json: unknown) => (isTiptapNode(json) ? templatePartialKeys(json) : []);
  const byId = new Map(sections.map((one) => [one.id, one.name]));
  const byName = new Map(sections.map((one) => [one.name, one.id]));
  const keysOf = new Map(sections.map((one) => [one.name, keys(one.contentJson)]));
  return (contentJson, resolutionPreset = null) => {
    const standard = (readResolutionPreset(resolutionPreset)?.items ?? []).flatMap((item) => (item.kind === "PARTIAL" ? (byId.get(item.partialId) ?? []) : []));
    return [...clausesWithin([...keys(contentJson), ...standard], keysOf)].flatMap((name) => byName.get(name) ?? []);
  };
}
