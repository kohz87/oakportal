const FONT = "Georgia";
const INK = "1A1A1A";

// The Word styles that match the printed page: Georgia 11 pt, 1.5 line spacing, the PDF's heading sizes.
export const DOCX_STYLES = {
  default: {
    document: { run: { font: FONT, size: 22, color: INK }, paragraph: { spacing: { after: 160, line: 360 } } },
    heading1: { run: { font: FONT, size: 32, bold: true, color: INK }, paragraph: { spacing: { before: 0, after: 160 } } },
    heading2: { run: { font: FONT, size: 26, bold: true, color: INK }, paragraph: { spacing: { before: 240, after: 120 } } },
    heading3: { run: { font: FONT, size: 24, bold: true, color: INK }, paragraph: { spacing: { before: 200, after: 80 } } },
    heading4: { run: { font: FONT, size: 22, bold: true, color: INK }, paragraph: { spacing: { before: 160, after: 80 } } },
  },
};
