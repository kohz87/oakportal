// The plain sentence for the first box the browser calls invalid: a number or date outside its limits says so, anything else
// is a box left empty.
export interface InvalidBox {
  type?: string;
  min?: string;
  max?: string;
  validity?: { rangeOverflow?: boolean; rangeUnderflow?: boolean };
}

export function invalidBoxMessage(box: InvalidBox): string {
  const isDate = box.type === "date";
  if (box.validity?.rangeUnderflow && box.min) return isDate ? "Pick a date on or after " + box.min + "." : "Use a number of at least " + box.min + ".";
  if (box.validity?.rangeOverflow && box.max) return isDate ? "Pick a date on or before " + box.max + "." : "Use a number of at most " + box.max + ".";
  return "Fill in the box that is marked with a star.";
}
