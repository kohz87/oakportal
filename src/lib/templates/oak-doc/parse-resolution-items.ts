export type ResolutionSections = { subject: string; sections: { heading: string; body: string }[] };

// The numbered resolutions typed in the Generate wizard. Each resolution starts with a line "## HEADING" followed by its text; any
// text above the first "##" line is the subject heading. A blank line in the text starts a new paragraph.
export function parseResolutionItems(text: string): ResolutionSections {
  const subject: string[] = [];
  const sections: { heading: string; lines: string[] }[] = [];
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const heading = /^##\s*(.*)$/.exec(line);
    if (heading) sections.push({ heading: (heading[1] ?? "").trim(), lines: [] });
    else if (sections.length > 0) sections[sections.length - 1]?.lines.push(line);
    else subject.push(line);
  }
  return {
    subject: subject.join(" ").trim(),
    sections: sections.map((section) => ({ heading: section.heading, body: section.lines.join("\n").trim() })),
  };
}
