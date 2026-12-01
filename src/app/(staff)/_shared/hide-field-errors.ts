import { pinFieldHeight } from "./pin-field-height";

// The person has typed in a control: the server's messages for it are hidden at once, without waiting for the next submit. A server
// message is marked data-field-error="<key>" (the key of fieldErrors it came from; several keys are separated by spaces). The ones
// hidden are those inside the control's own .field or fieldset (a group of ticks), and those anywhere in the form whose key is the
// control's name, or the name of the date field it types into (a date box's typed input has no name of its own; a message can sit
// outside the .field). A message with no such mark, like a date box's own "not a date" note, is left
// alone: it comes from the page, not the server. Hidden messages are marked data-cleared so the next result can show them again.
// Returns the keys that were hidden now (none when nothing was shown), so the caller can drop exactly those keys from the result.
export function hideFieldErrors(target: EventTarget | null): string[] {
  if (!(target instanceof Element)) return [];
  const keysOf = (message: Element) => (message.getAttribute("data-field-error") ?? "").split(" ").filter(Boolean);
  const names = [target.getAttribute("name"), target.getAttribute("data-date-field")].filter((name): name is string => Boolean(name));
  const found = new Set<HTMLElement>();
  for (const scope of [target.closest(".field"), target.closest("fieldset")]) {
    scope?.querySelectorAll<HTMLElement>("[data-field-error]").forEach((message) => found.add(message));
  }
  target.closest("form")?.querySelectorAll<HTMLElement>("[data-field-error]").forEach((message) => {
    if (keysOf(message).some((key) => names.includes(key))) found.add(message);
  });
  const keys = new Set<string>();
  found.forEach((message) => {
    if (!message.hidden) pinFieldHeight(message);
  });
  found.forEach((message) => {
    if (message.hidden) return;
    message.hidden = true;
    message.setAttribute("data-cleared", "");
    keysOf(message).forEach((key) => keys.add(key));
  });
  return [...keys];
}

