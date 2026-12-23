// The four looks of a bundled document font, each a file of its own: Chrome cannot put a variable font into a PDF as an ordinary named font.
export const FONT_FACES = [
  { weight: 400, style: "normal", file: "Regular" },
  { weight: 700, style: "normal", file: "Bold" },
  { weight: 400, style: "italic", file: "Italic" },
  { weight: 700, style: "italic", file: "BoldItalic" },
] as const;
