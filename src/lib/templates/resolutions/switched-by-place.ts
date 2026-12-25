import type { SectionTicks } from "@/lib/templates/sections/decide-sections";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { ResolutionList } from "./resolution-list-schema";
import { SUBJECT_LINE_KEY } from "./subject-line-key";

// The resolutions a document starts with, when somebody switched off the template's place for them, or for their subject line (a preview, or a draft from before the list): they are
// switched off one by one, so that each can be switched on again, and there is no subject.
export function switchedByPlace(list: ResolutionList, sections: readonly SectionNode[], ticks: SectionTicks): ResolutionList {
  const isOff = (one: SectionNode) => ticks[one.attrs.id] === false;
  const off = sections.some((one) => one.attrs.repeat === "resolutions" && isOff(one));
  return {
    subject: sections.some((one) => one.attrs.rule?.field === SUBJECT_LINE_KEY && isOff(one)) ? "" : list.subject,
    items: off ? list.items.map((item) => ({ ...item, on: false as const })) : list.items,
  };
}
