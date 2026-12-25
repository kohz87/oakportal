// Makes value the option a select goes back to when its form is reset, as defaultValue does for a text box: a select otherwise keeps the one it was first
// drawn with, so after a save it showed the old choice and the next save sent that. A choice that is not saved yet stays chosen.
export function moveDefaultOption(select: HTMLSelectElement, value: string): void {
  const options = [...select.options];
  const before = options.find((option) => option.defaultSelected);
  if (before?.value === value || !options.some((option) => option.value === value)) return;
  const shown = select.value === before?.value ? value : select.value;
  for (const option of options) option.defaultSelected = option.value === value;
  select.value = shown;
}
