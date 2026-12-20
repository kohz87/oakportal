// The number of columns (of 12) a question of this width spans in the PDF grid. Any width the form does not name is a full row.
export function pdfColSpan(width: number): number {
  switch (width) {
    case 25:
      return 3;
    case 33:
      return 4;
    case 50:
      return 6;
    case 66:
      return 8;
    case 75:
      return 9;
    default:
      return 12;
  }
}
