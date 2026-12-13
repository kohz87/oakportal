import { describe, expect, it, vi } from "vitest";
import type { ActionResult } from "../../../../_shared/action-result";
import { draftSaveStatus, type DraftSaveMemory } from "./draft-save-status";
import { nextDraftSaveMemory } from "./next-draft-save-memory";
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

  it("leaves the header note at Draft saved after a rename", async () => {
    let title = "Old";
    let busy: string | null = null;
    let memory: DraftSaveMemory = { wasBusy: false, saved: "Old" };
    const look = () => {
      const input = { envelopeId: "e1", busy, error: null, snapshot: title };
      memory = nextDraftSaveMemory(memory, input);
      return draftSaveStatus(memory, input);
    };
    const seen: string[] = [];
    const save = titleSaver({
      save: async () => ({ ok: true }),
      busy: (on) => {
        busy = on ? "title" : null;
        seen.push(look());
      },
      fail: () => {},
      saved: (next) => (title = next),
    });
    await save("e1", "New", title);
    expect(seen).toEqual(["saving", "saved"]);
  });
});

describe("the saved note and an unsaved title", () => {
  const input = { envelopeId: "e1", busy: null, error: null, snapshot: "new", titleUnsaved: true };

  it("never says saved while the title on screen was not stored", () => {
    const memory: DraftSaveMemory = { wasBusy: true, saved: "old" };
    expect(nextDraftSaveMemory(memory, input).saved).toBe("old");
    expect(draftSaveStatus({ wasBusy: false, saved: "new" }, input)).toBe("unsaved");
  });
});
