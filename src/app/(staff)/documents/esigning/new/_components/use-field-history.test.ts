import { beforeEach, describe, expect, it, vi } from "vitest";
import { useFieldHistory } from "./use-field-history";
import type { WizardField } from "../_lib/wizard-types";

// Each useState and useRef call takes the next slot; render() starts again from slot 0 so the same slots come back.
const h = vi.hoisted(() => ({ slots: [] as unknown[], next: 0 }));

vi.mock("react", async (original) => {
  const slot = (init: () => unknown) => {
    const i = h.next++;
    if (!(i in h.slots)) h.slots[i] = init();
    return i;
  };
  return {
    ...(await original<typeof import("react")>()),
    useState: (value: unknown) => {
      const i = slot(() => value);
      return [h.slots[i], (next: unknown) => { h.slots[i] = next; }];
    },
    useRef: (value: unknown) => h.slots[slot(() => ({ current: value }))],
  };
});

const useHistoryNow = () => {
  h.next = 0;
  return useFieldHistory();
};

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("useFieldHistory", () => {
  beforeEach(() => {
    h.slots = [];
    h.next = 0;
  });

  it("can undo one added field, and then redo it", () => {
    useHistoryNow().commit([], [f("1")]);
    expect(useHistoryNow().canUndo).toBe(true);
    expect(useHistoryNow().canRedo).toBe(false);
    expect(useHistoryNow().undo([f("1")])).toEqual([]);
    expect(useHistoryNow().canRedo).toBe(true);
    expect(useHistoryNow().redo([])).toEqual([f("1")]);
  });

  it("treats a drag as one step: the list from before the drag is restored", () => {
    const first = f("1");
    const moved = f("1", { rect: { x: 0.5, y: 0.5, width: 0.2, height: 0.1 } });
    useHistoryNow().touch([first]);
    useHistoryNow().touch([moved]);
    useHistoryNow().commit([moved], [moved]);
    expect(useHistoryNow().undo([moved])).toEqual([first]);
    expect(useHistoryNow().canUndo).toBe(false);
  });

  it("forgets its history on reset", () => {
    useHistoryNow().commit([], [f("1")]);
    useHistoryNow().reset();
    expect(useHistoryNow().canUndo).toBe(false);
    expect(useHistoryNow().undo([f("1")])).toBeNull();
  });
});
