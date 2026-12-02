import { describe, expect, it, vi } from "vitest";
import { runConfirmedAction } from "./run-confirmed-action";

describe("runConfirmedAction", () => {
  it("shows the done message as a toast after a successful remove", async () => {
    const toast = vi.fn();
    const error = await runConfirmedAction(async () => ({ ok: true as const }), new FormData(), "Entry removed", toast);
    expect(error).toBeNull();
    expect(toast).toHaveBeenCalledWith("Entry removed");
  });
  it("shows no toast and returns the error when the action fails", async () => {
    const toast = vi.fn();
    const error = await runConfirmedAction(async () => ({ ok: false as const, error: "Not allowed", fieldErrors: {} }), new FormData(), "Entry removed", toast);
    expect(error).toBe("Not allowed");
    expect(toast).not.toHaveBeenCalled();
  });
  it("works without a message or a toast", async () => {
    await expect(runConfirmedAction(async () => ({ ok: true as const }), new FormData(), undefined, undefined)).resolves.toBeNull();
  });
});
