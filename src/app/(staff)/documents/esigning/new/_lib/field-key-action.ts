export interface FieldKeyPress {
  key: string;
  // Where the key went: the page body (nothing focused), somewhere inside the step (or the full screen page), or elsewhere.
  zone: "body" | "inside" | "outside";
  // Focus is in a text box, a list or an editable area, where Delete and Escape belong to that control.
  editable: boolean;
  // Focus is in something with its own keys: the Ask Score window, a menu, a popover or a dialog.
  blocked: boolean;
  // Something already handled this key press.
  defaultPrevented: boolean;
  // Ctrl, Cmd or Alt is held, or an input method is composing text.
  modified: boolean;
  // The full screen page is open: it closes itself on Escape.
  fullScreen: boolean;
}

// What a key press does to the selected field: Delete or Backspace removes it, Escape lets go of it.
export function fieldKeyAction(press: FieldKeyPress): "delete" | "deselect" | null {
  if (press.zone === "outside" || press.editable || press.blocked || press.defaultPrevented || press.modified) return null;
  if (press.key === "Delete" || press.key === "Backspace") return "delete";
  if (press.key === "Escape" && !press.fullScreen) return "deselect";
  return null;
}
