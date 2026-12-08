// Back shows whenever the person is inside a folder, whatever the state of the listing: a listing that failed must never leave them with no way back.
export function pickerBackVisible(depth: number): boolean {
  return depth > 0;
}
