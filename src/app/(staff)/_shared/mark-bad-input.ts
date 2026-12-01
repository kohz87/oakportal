// What a number box posts when the person typed something that is not a number (the browser sends "", as if left blank).
export const BAD_INPUT_VALUE = "not a number";

// A browser sends "" for a number box holding text such as "abc", which a server would read as "left blank" and save
// silently. This puts a visible value there instead, so the server can say "enter a number" beside the field. Only number
// boxes: a half-typed date also counts as bad input, and a date box should stay "blank" for the server to judge.
export function markBadInput(data: FormData, controls: Iterable<{ name?: string; type?: string; validity?: { badInput: boolean } }>): void {
  for (const control of controls) {
    if (control.name && control.type === "number" && control.validity?.badInput) data.set(control.name, BAD_INPUT_VALUE);
  }
}
