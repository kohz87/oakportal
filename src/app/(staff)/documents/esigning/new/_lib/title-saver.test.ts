import { describe, expect, it, vi } from "vitest";
import type { ActionResult } from "../../../../_shared/action-result";
import { draftSaveStatus } from "./draft-save-status";
import { titleSaver } from "./title-saver";

const io = (save: (input: { envelopeId: string; title: string }) => Promise<ActionResult>) => ({ save: vi.fn(save), busy: vi.fn(), fail: vi.fn(), saved: vi.fn() });

describe("titleSaver", () => {
  it("stores the last value when a second edit arrives during a save", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const stored: string[] = [];
    const calls = io(async ({ title }) => {
      await gate;
      stored.push(title);
      return { ok: true };
    });
    const save = titleSaver(calls);
    const first = save("e1", "A", "Old");
    const second = save("e1", "AB", "Old");
    release();
    await Promise.all([first, second]);
    expect(stored).toEqual(["A", "AB"]);
    expect(calls.saved).toHaveBeenLastCalledWith("AB");
    expect(calls.busy.mock.calls).toEqual([[true], [false]]);
  });

  it("shows an error when the request fails or is refused, and lets the same value be tried again", async () => {
    const broken = io(async () => {
      throw new Error("network");
    });
    const save = titleSaver(broken);
    await save("e1", "A", "Old");
    await save("e1", "A", "Old");
    expect(broken.save).toHaveBeenCalledTimes(2);
    expect(broken.fail).toHaveBeenLastCalledWith("The title could not be saved. Try again.");
    expect(broken.busy).toHaveBeenLastCalledWith(false);
    const refused = io(async () => ({ ok: false, error: "Check the form.", fieldErrors: { title: ["Give the envelope a title."] } }));
    await titleSaver(refused)("e1", "  ", "Old");
    expect(refused.fail).toHaveBeenLastCalledWith("Give the envelope a title.");
    expect(refused.saved).not.toHaveBeenCalled();
  });

  it("clears its error when the stored title is typed back, and only after a failure", async () => {
    const calls = io(async () => ({ ok: false, error: "Give the envelope a title.", fieldErrors: {} }));
    const save = titleSaver(calls);
    await save("e1", "Old", "Old");
    expect(calls.fail).not.toHaveBeenCalled();
    await save("e1", "", "Old");
    expect(calls.fail).toHaveBeenLastCalledWith("Give the envelope a title.");
    await save("e1", "Old", "Old");
    expect(calls.fail).toHaveBeenLastCalledWith(null);
  });

  it("leaves the saved note at Draft saved after a rename", async () => {
    let stored = "Old";
    const typed = "New";
    let saving = false;
    const look = () => draftSaveStatus({ envelopeId: "e1", saving, unsaved: stored !== typed, failed: false });
    const seen = [look()];
    const save = titleSaver({
      save: async () => ({ ok: true }),
      busy: (on) => {
        saving = on;
        seen.push(look());
      },
      fail: () => {},
      saved: (next) => (stored = next),
    });
    await save("e1", typed, stored);
    expect(seen).toEqual(["unsaved", "saving", "saved"]);
  });
});
