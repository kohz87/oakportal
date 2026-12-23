import { convertMillimetersToTwip, PageOrientation } from "docx";

export interface MarginsMm {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

// The page size and margins for a Word section, and the width the text has between them. margins: the workspace's, where the letterhead stands; text: those of the text, when it has its own.
export function pageSetup(pageSize: "A4" | "LETTER", margins: MarginsMm, text: MarginsMm = margins) {
  const width = pageSize === "LETTER" ? 12240 : 11906;
  const height = pageSize === "LETTER" ? 15840 : 16838;
  const margin = {
    top: convertMillimetersToTwip(text.top),
    bottom: convertMillimetersToTwip(text.bottom),
    left: convertMillimetersToTwip(text.left),
    right: convertMillimetersToTwip(text.right),
    header: convertMillimetersToTwip(Math.min(margins.top, 10)),
    footer: convertMillimetersToTwip(Math.min(margins.bottom, 10)),
  };
  return {
    page: { size: { width, height, orientation: PageOrientation.PORTRAIT }, margin },
    widthTwips: width - margin.left - margin.right,
  };
}
