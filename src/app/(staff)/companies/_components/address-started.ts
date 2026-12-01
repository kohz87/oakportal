// True when any address box has something in it, so the postal code and street name are needed (a blank address means none).
export function addressStarted(boxes: Iterable<{ value: string }>): boolean {
  return [...boxes].some((box) => box.value.trim() !== "");
}
