type Pinned = Pick<HTMLElement, "style" | "hasAttribute" | "removeAttribute">;

// A new result has come back: every message hidden by hideFieldErrors is shown again (the result decides what is still wrong), and the
// heights kept for those fields and the spacers left for messages outside a field (see pinFieldHeight) are let go. The form itself is
// cleaned too, should it ever carry a kept height.
export function showHiddenFieldErrors(form: Pick<HTMLFormElement, "querySelectorAll"> | null): void {
  form?.querySelectorAll<HTMLElement>("[data-cleared]").forEach((message) => {
    message.hidden = false;
    message.removeAttribute("data-cleared");
  });
  const release = (box: Pinned) => {
    box.style.minHeight = "";
    box.removeAttribute("data-pinned-height");
  };
  form?.querySelectorAll<HTMLElement>("[data-pinned-height]").forEach(release);
  form?.querySelectorAll<HTMLElement>("[data-pin-spacer]").forEach((spacer) => spacer.remove());
  const own = form as unknown as Pinned | null;
  if (own && "hasAttribute" in own && own.hasAttribute("data-pinned-height")) release(own);
}
