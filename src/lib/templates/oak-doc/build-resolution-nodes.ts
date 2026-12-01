import type { Element } from "domhandler";
import type { ResolutionSections } from "./parse-resolution-items";
import { resolutionParagraph } from "./resolution-paragraph";
import { resolutionParagraphs } from "./resolution-paragraphs";
import type { ResolutionPrototype } from "./resolution-prototype";
import { resolutionRun } from "./resolution-run";
import { resolutionTextRun } from "./resolution-text-run";
import { wordElement } from "./word-element";

// The paragraphs of the numbered resolutions: an optional bold subject, then each resolution as a bold "1.<tab>HEADING" line followed by
// its text (a blank line starts a paragraph, a single newline a line break).
export function buildResolutionNodes(prototype: ResolutionPrototype, parsed: ResolutionSections): Element[] {
  const made: Element[] = [];
  if (parsed.subject) made.push(resolutionParagraph(prototype, false, [resolutionTextRun(prototype, parsed.subject, true)]));
  parsed.sections.forEach((section, index) => {
    made.push(
      resolutionParagraph(prototype, true, [
        resolutionTextRun(prototype, index + 1 + ".", true),
        resolutionRun(prototype, [wordElement("w:tab")], true),
        resolutionTextRun(prototype, section.heading, true),
      ]),
    );
    for (const lines of resolutionParagraphs(section.body)) {
      const runs: Element[] = [];
      lines.forEach((line, lineIndex) => {
        if (lineIndex > 0) runs.push(resolutionRun(prototype, [wordElement("w:br")], false));
        runs.push(resolutionTextRun(prototype, line, false));
      });
      made.push(resolutionParagraph(prototype, false, runs));
    }
  });
  return made;
}
