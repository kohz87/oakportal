import { readLayoutWidth } from "@/server/forms/layout-width";

// The canvas cell class for one question: its width (a page break always spans the whole canvas), and a new row when
// it starts one. The widths are shown side by side by the canvas's container query, so staff see the form's layout.
export interface BuilderCellFields {
  layoutWidth?: unknown;
  breakBefore?: boolean;
  isPageBreak?: boolean;
}

export function builderCellClass(field: BuilderCellFields): string {
  const width = field.isPageBreak ? 100 : readLayoutWidth(field.layoutWidth);
  const classes = ["frm-w-" + width];
  if (field.breakBefore && !field.isPageBreak) classes.push("frm-new");
  return classes.join(" ");
}
