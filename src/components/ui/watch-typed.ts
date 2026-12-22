import { countsAsTyped } from "./counts-as-typed";
import { DIALOG_DIRTY_EVENT } from "./mark-dialog-dirty";
import { FORM_SAVED_EVENT } from "./form-saved-event";

type Panelish = Pick<EventTarget, "addEventListener" | "removeEventListener">;

// Keeps memory.typed up to date for a dialog or panel: set by a change to a field in a form (not in a dialog opened inside it) or
// by markDialogDirty; cleared only when a save has worked (FORM_SAVED_EVENT). A reset after a failed save does not clear it.
// Each form is remembered by itself, so saving one form never forgets what was typed in another; a save told from outside any form
// (the whole panel) forgets everything. Returns the function that stops watching.
export function watchTyped(panel: Panelish, memory: { typed: boolean }): () => void {
  const typedIn = new Set<Node | null>();
  const formOf = (target: EventTarget | null): Node | null => (target as Partial<Element> | null)?.closest?.("form") ?? null;
  const remember = (event: Event) => {
    if (countsAsTyped(event.target as { closest: (selector: string) => unknown } | null, panel)) markTyped(event);
  };
  const markTyped = (event: Event) => {
    typedIn.add(formOf(event.target));
    memory.typed = true;
  };
  const forget = (event: Event) => {
    const saved = formOf(event.target);
    if (saved === null) typedIn.clear();
    typedIn.delete(saved);
    typedIn.delete(null);
    // A form that has left the page took its text with it.
    for (const form of typedIn) if (form?.isConnected === false) typedIn.delete(form);
    memory.typed = typedIn.size > 0;
  };
  panel.addEventListener("input", remember);
  panel.addEventListener("change", remember);
  panel.addEventListener(DIALOG_DIRTY_EVENT, markTyped);
  panel.addEventListener(FORM_SAVED_EVENT, forget);
  return () => {
    panel.removeEventListener("input", remember);
    panel.removeEventListener("change", remember);
    panel.removeEventListener(DIALOG_DIRTY_EVENT, markTyped);
    panel.removeEventListener(FORM_SAVED_EVENT, forget);
  };
}
