import { describe, expect, it, vi } from "vitest";
import { DIALOG_DIRTY_EVENT, markDialogDirty } from "./mark-dialog-dirty";

describe("markDialogDirty", () => {
  it("sends a bubbling event the dialog listens for", () => {
    const dispatchEvent = vi.fn();
    markDialogDirty({ dispatchEvent } as unknown as Element);
    expect(dispatchEvent).toHaveBeenCalledTimes(1);
    const event = dispatchEvent.mock.calls[0][0] as CustomEvent;
    expect(event.type).toBe(DIALOG_DIRTY_EVENT);
    expect(event.bubbles).toBe(true);
  });
});
