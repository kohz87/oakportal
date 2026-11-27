import { convertMillimetersToTwip, PageOrientation } from "docx";

export interface MarginsMm {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

// The page size and margins for a Word section, and the width the text has between the margins.
export function pageSetup(pageSize: "A4" | "LETTER", margins: MarginsMm) {
  const width = pageSize === "LETTER" ? 12240 : 11906;
  const height = pageSize === "LETTER" ? 15840 : 16838;
  const margin = {
    top: convertMillimetersToTwip(margins.top),
    bottom: convertMillimetersToTwip(margins.bottom),
    left: convertMillimetersToTwip(margins.left),
    right: convertMillimetersToTwip(margins.right),
    header: convertMillimetersToTwip(Math.min(margins.top, 10)),
    footer: convertMillimetersToTwip(Math.min(margins.bottom, 10)),
  };
  return {
    page: { size: { width, height, orientation: PageOrientation.PORTRAIT }, margin },
    widthTwips: width - margin.left - margin.right,
  };
}
