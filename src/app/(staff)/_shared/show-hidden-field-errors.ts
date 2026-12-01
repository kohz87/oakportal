// A new result has come back: every message hidden by hideFieldErrors is shown again (the result decides what is still wrong).
export function showHiddenFieldErrors(form: Pick<HTMLFormElement, "querySelectorAll"> | null): void {
  form?.querySelectorAll<HTMLElement>("[data-cleared]").forEach((message) => {
    message.hidden = false;
    message.removeAttribute("data-cleared");
  });
}
