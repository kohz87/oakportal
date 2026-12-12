import { fitTextBox } from "@/lib/esigning-fields/fit-text-box";

export interface PreviewLine {
  text: string;
  over: boolean;
  style: { left: string; top: string; fontSize: string };
}

// The typed answer as lines placed inside its box, laid out the way the stamp will lay it out. width and height are the
// box in PDF points; positions come out as percentages of the box, and the size in container height units.
export function previewLines(value: string, width: number, height: number, measure: (text: string, size: number) => number): PreviewLine[] {
  if (value === "" || !(width > 0) || !(height > 0)) return [];
  const layout = fitTextBox({ text: value, width, height, measure });
  return layout.lines.map((line) => ({
    text: line.text,
    over: !layout.fits,
    style: {
      left: (line.x / width) * 100 + "%",
      top: ((line.baseline - layout.size * 0.8) / height) * 100 + "%",
      fontSize: (layout.size / height) * 100 + "cqh",
    },
  }));
}
