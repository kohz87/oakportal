import { ownRule } from "@/lib/templates/sections/parts/own-rule";
import { applyLiveRules } from "../apply-live-rules";
import type { LiveDocument } from "../live-document";
import type { LiveSection } from "../live-state-schema";
import { textSectionAttrs } from "../text-section-attrs";
import { toggleSection } from "../toggle-section";
import { baseSectionAttrs } from "./base-section-attrs";
import { sectionGroups } from "./section-groups";

// Switches one row of the list on or off, with the parts of a resolution. Off, all of it leaves the text; on, its first section is back with what follows it, and a part with a rule of its own is as that rule says. The same document
// when it can't be: a section that is always on, or the last text there is. held: as for applyLiveRules.
export function switchLiveSection(live: LiveDocument, id: string, on: boolean, held?: ReadonlySet<string>): LiveDocument {
  const inText = textSectionAttrs(live.doc);
  const [head, ...parts] = sectionGroups(live.state, inText).find(([first]) => first === id) ?? [];
  if (head === undefined || live.state.sections[head]!.by === "required") return live;
  if (!on) {
    const next = [head, ...parts].reduce((now, one) => toggleSection(now, one, false, "person"), live);
    return next.state.sections[head]!.on ? live : next;
  }
  const attrs = new Map(baseSectionAttrs(live.state, inText).map((one) => [one.id, one]));
  const isWith = (one: string) => attrs.get(one)?.partOf === head && ownRule(attrs.get(one)!) === null;
  const next = [head, ...parts.filter(isWith)].reduce((now, one) => toggleSection(now, one, true, "person"), live);
  const free = (one: LiveSection): LiveSection => (one.by === "person" ? { ...one, by: "default" } : one);
  const sections = { ...next.state.sections, ...Object.fromEntries(parts.filter((one) => !isWith(one)).map((one) => [one, free(next.state.sections[one]!)])) };
  return parts.length === 0 ? next : applyLiveRules({ ...next, state: { ...next.state, sections } }, held).live;
}
