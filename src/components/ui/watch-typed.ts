import { countsAsTyped } from "./counts-as-typed";
import { DIALOG_DIRTY_EVENT } from "./mark-dialog-dirty";
import { FORM_SAVED_EVENT } from "./form-saved-event";

type Panelish = Pick<EventTarget, "addEventListener" | "removeEventListener">;

// Keeps memory.typed up to date for a dialog or panel: set by a change to a field in a form (not in a dialog opened inside it) or
// by markDialogDirty; cleared only when a save has worked (FORM_SAVED_EVENT). A reset after a failed save does not clear it.
// Returns the function that stops watching.
export function watchTyped(panel: Panelish, memory: { typed: boolean }): () => void {
  const remember = (event: Event) => {
    if (countsAsTyped(event.target as { closest: (selector: string) => unknown } | null, panel)) memory.typed = true;
  };
  const markTyped = () => {
    memory.typed = true;
  };
  const forget = () => {
    memory.typed = false;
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
