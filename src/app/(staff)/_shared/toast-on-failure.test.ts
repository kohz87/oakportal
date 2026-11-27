import { describe, expect, it, vi } from "vitest";
import { actionFailureText } from "./action-failure-text";
import type { ActionState } from "./action-result";
import { toastOnFailure } from "./toast-on-failure";

describe("toastOnFailure", () => {
  it("toasts the message of a refused action and returns the result unchanged", async () => {
    const toast = vi.fn();
    const refused: ActionState = { ok: false, error: "You do not have permission to do this.", fieldErrors: {} };
    const result = await toastOnFailure<ActionState, ActionState>(async () => refused, actionFailureText, toast, null, new FormData());
    expect(result).toBe(refused);
    expect(toast).toHaveBeenCalledWith("You do not have permission to do this.");
  });

  it("stays quiet when the action worked", async () => {
    const toast = vi.fn();
    await toastOnFailure<ActionState, ActionState>(async () => ({ ok: true }), actionFailureText, toast, null, new FormData());
    expect(toast).not.toHaveBeenCalled();
  });
});
