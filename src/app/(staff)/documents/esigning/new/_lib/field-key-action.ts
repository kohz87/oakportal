export interface FieldKeyPress {
  key: string;
  // Where the key went: the page body (nothing focused), somewhere inside the step (or the full screen page), or elsewhere.
  zone: "body" | "inside" | "outside";
  // Focus is on the document page or one of its fields.
  onPage: boolean;
  // Focus is in a text box, a list or an editable area, where these keys belong to that control.
  editable: boolean;
  // Focus is in something with its own keys: the Ask Score window, a menu, a popover or a dialog.
  blocked: boolean;
  // Something already handled this key press.
  defaultPrevented: boolean;
  // Ctrl or Cmd is held.
  command: boolean;
  shift: boolean;
  // Alt is held, or an input method is composing text.
  alt: boolean;
  // The full screen page is open: it handles Escape itself.
  fullScreen: boolean;
  selected: boolean;
  // A field type is armed, so a click on the page would place it.
  armed: boolean;
}

export type FieldKeyAction = "delete" | "deselect" | "disarm" | "undo" | "redo" | "duplicate" | { nudge: [number, number] } | null;

// Distances are fractions of the page; Shift takes the larger step.
const STEP = 0.005;
const BIG_STEP = 0.02;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// What a key press does on step 3: undo, redo and duplicate with Ctrl or Cmd; Delete, the arrows and Escape otherwise.
export function fieldKeyAction(press: FieldKeyPress): FieldKeyAction {
  if (press.zone === "outside" || press.editable || press.blocked || press.defaultPrevented || press.alt) return null;
  if (press.command) {
    const letter = press.key.toLowerCase();
    if (letter === "z") return press.shift ? "redo" : "undo";
    if (letter === "y") return "redo";
    if (letter === "d") return press.selected ? "duplicate" : null;
    return null;
  }
  if (press.key === "Escape") {
    if (press.fullScreen) return null;
    if (press.armed) return "disarm";
    return press.selected ? "deselect" : null;
  }
  if (!press.selected) return null;
  if (press.key === "Delete" || press.key === "Backspace") return "delete";
  const arrow = ARROWS[press.key];
  // Elsewhere in the step (the page buttons, the signer chips) the arrows are left alone.
  if (!arrow || !(press.onPage || press.zone === "body")) return null;
  const step = press.shift ? BIG_STEP : STEP;
  return { nudge: [arrow[0] * step, arrow[1] * step] };
}
