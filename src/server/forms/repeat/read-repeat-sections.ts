import { isPageBoundary } from "@/server/forms/is-page-boundary";
import { readRepeatSettings } from "./read-repeat-settings";
import type { RepeatSection, SectionField } from "./repeat-types";
import { isRepeatStart } from "./is-repeat-start";
import { isRepeatEnd } from "./is-repeat-end";


// Groups ordered form fields into non-overlapping repeating sections from repeat_start markers.
export function readRepeatSections<F extends SectionField>(fields: readonly F[]): RepeatSection<F>[] {
  const sections: RepeatSection<F>[] = [];
  let index = 0;

  while (index < fields.length) {
    const start = fields[index]!;
    if (!isRepeatStart(start)) {
      index += 1;
      continue;
    }

    let endField: F | null = null;
    let closeIndex = -1;
    let stopIndex = fields.length;

    for (let cursor = index + 1; cursor < fields.length; cursor += 1) {
      const candidate = fields[cursor]!;
      if (isRepeatStart(candidate)) {
        if (cursor < stopIndex) stopIndex = cursor;
        break;
      }
      if (isRepeatEnd(candidate)) {
        endField = candidate;
        closeIndex = cursor;
        break;
      }
      if (isPageBoundary(candidate) && cursor < stopIndex) {
        stopIndex = cursor;
      }
    }

    const endIndex = closeIndex >= 0 ? closeIndex + 1 : stopIndex;
    const memberEnd = closeIndex >= 0 ? closeIndex : stopIndex;
    const members: F[] = [];
    for (let cursor = index + 1; cursor < memberEnd; cursor += 1) {
      const candidate = fields[cursor]!;
      if (candidate.type !== "PAGE_BREAK") members.push(candidate);
    }

    sections.push({
      start,
      end: endField,
      startIndex: index,
      endIndex,
      fields: members,
      settings: readRepeatSettings(start.validation),
    });

    index = endIndex;
  }

  return sections;
}
