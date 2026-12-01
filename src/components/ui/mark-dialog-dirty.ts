// Something inside a dialog or panel has been changed that is not a form field (a signature drawn on a canvas, say).
// Dialog and Drawer listen for this event and then ask before Escape, the X or a click outside throws the change away.
export const DIALOG_DIRTY_EVENT = "oak-dialog-dirty";

export function markDialogDirty(from: Element): void {
  from.dispatchEvent(new CustomEvent(DIALOG_DIRTY_EVENT, { bubbles: true }));
}
