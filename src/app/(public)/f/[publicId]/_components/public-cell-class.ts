const SIDE_BY_SIDE_WIDTHS = [25, 33, 50, 66, 75];

// The class names for one question's cell in the public grid. A width under 100 sits beside its neighbours on screens
// 768px wide and over (the width classes are only set in that container query); breakBefore starts a new row. Anything
// that is not one of the widths is treated as full width.
export function publicCellClass(width: number | null | undefined, breakBefore: boolean | undefined): string {
  const classes = ["pub-cell"];
  if (width !== null && width !== undefined && SIDE_BY_SIDE_WIDTHS.includes(width)) classes.push("pub-w-" + width);
  if (breakBefore) classes.push("pub-new");
  return classes.join(" ");
}
