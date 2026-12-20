// The stored value of what was typed or picked in a dropdown that also takes the person's own answer: a wording that is one of
// the choices (and not also another choice's value) is that choice's value; anything else is the person's own text.
export function dropdownValueOfText(options: readonly { value: string; label: string }[], text: string): string {
  const wanted = text.trim();
  if (wanted === "" || options.some((option) => option.value === wanted)) return text;
  const hits = options.filter((option) => option.label.trim() === wanted);
  return hits.length === 1 ? hits[0]!.value : text;
}
