import { describe, expect, it, vi } from "vitest";
import { watchTyped } from "@/components/ui/watch-typed";
import { useSavedToast } from "./use-saved-toast";

// The real hook and the real "was something typed" watcher, with a plain event target standing in for the panel (hooks stubbed).
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => null,
  useRef: () => ({ current: null }),
  useEffect: (effect: () => void) => void effect(),
}));

describe("a dialog or drawer after a save", () => {
  const useAfterSave = (state: { ok: boolean }) => {
    const panel = new EventTarget();
    const memory = { typed: false };
    watchTyped(panel, memory);
    memory.typed = true;
    useSavedToast(state, "Question saved", { current: panel as unknown as HTMLElement });
    return memory.typed;
  };

  it("still asks after a failed save", () => {
    expect(useAfterSave({ ok: false })).toBe(true);
  });

  it("no longer asks after a save that worked", () => {
    expect(useAfterSave({ ok: true })).toBe(false);
  });
});
