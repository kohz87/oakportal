// A message under a field is about to go: the field keeps the height it has now, so nothing below it moves while the person fixes
// the other fields. Only a field (.field) or a group of ticks (fieldset) is ever pinned, never the form. A message that sits outside
// any field (directly in the form, like a due date's) gets a blank spacer of its own height right after it. Both are let go when the
// next result comes back (see showHiddenFieldErrors).
export function pinFieldHeight(message: Element): void {
  const box = message.closest(".field") ?? message.closest("fieldset");
  const height = message.getBoundingClientRect().height;
  if (!box) {
    const spacer = message.ownerDocument?.createElement("div");
    if (!spacer || !message.after) return;
    spacer.setAttribute("data-pin-spacer", "");
    spacer.setAttribute("aria-hidden", "true");
    spacer.style.height = height + "px";
    spacer.style.flex = "none";
    message.after(spacer);
    return;
  }
  if (!("style" in box) || box.hasAttribute("data-pinned-height")) return;
  (box as HTMLElement).style.minHeight = box.getBoundingClientRect().height + "px";
  box.setAttribute("data-pinned-height", "");
}
