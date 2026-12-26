import { applyLiveRules } from "../apply-live-rules";
import type { LiveDocument } from "../live-document";
import type { LiveSection } from "../live-state-schema";
import { toggleSection } from "../toggle-section";
import { sectionGroups } from "./section-groups";

// Switches one row of the list on or off, with the parts of a resolution. Off, all of it leaves the text; on, its first section is back and each part is as its own rule or its text says. The same document
// when it can't be: a section that is always on, or the last text there is. held: as for applyLiveRules.
export function switchLiveSection(live: LiveDocument, id: string, on: boolean, held?: ReadonlySet<string>): LiveDocument {
  const [head, ...parts] = sectionGroups(live.state).find(([first]) => first === id) ?? [];
  if (head === undefined || live.state.sections[head]!.by === "required") return live;
  if (!on) {
    const next = [head, ...parts].reduce((now, one) => toggleSection(now, one, false, "person"), live);
    return next.state.sections[head]!.on ? live : next;
  }
  const next = toggleSection(live, head, true, "person");
  const free = (one: LiveSection): LiveSection => (one.by === "person" ? { ...one, by: "default" } : one);
  const sections = { ...next.state.sections, ...Object.fromEntries(parts.map((one) => [one, free(next.state.sections[one]!)])) };
  return parts.length === 0 ? next : applyLiveRules({ ...next, state: { ...next.state, sections } }, held).live;
}
