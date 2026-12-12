import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WizardField } from "../_lib/wizard-types";
import { FieldBox } from "./FieldBox";

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef: (initial: unknown) => ({ current: initial }),
}));

// One box's handlers, called with made-up events (there is no DOM here).
describe("FieldBox", () => {
  const field: WizardField = { key: "1", documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.4, y: 0.4, width: 0.2, height: 0.1 }, required: true, label: "" };
  const onSelect = vi.fn();
  const onRect = vi.fn();
  const onCommit = vi.fn();
  const box = () =>
    (FieldBox({ field, colour: "red", label: "Signature", selected: true, readOnly: false, onSelect, onRect, onCommit }) as ReactElement<Record<string, (event: unknown) => void>>).props;
  const element = {
    focus: vi.fn(),
    setPointerCapture: vi.fn(),
    closest: () => ({ getBoundingClientRect: () => ({ width: 100, height: 200 }) }),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("document", { activeElement: null });
    vi.stubGlobal("HTMLInputElement", class {});
  });

  const drag = (corner: string | undefined, by: { x: number; y: number }) => {
    const props = box();
    const at = { pointerId: 1, currentTarget: element, target: { dataset: { corner } }, preventDefault: vi.fn(), stopPropagation: vi.fn() };
    props.onPointerDown!({ ...at, clientX: 0, clientY: 0 });
    props.onPointerMove!({ ...at, clientX: by.x, clientY: by.y });
    props.onPointerUp!(at);
    return onRect.mock.lastCall![1] as WizardField["rect"];
  };

  it("resizes from the corner that is dragged, keeping the opposite corner still, and saves once", () => {
    const rect = drag("nw", { x: -10, y: -20 });
    expect(rect.x).toBeCloseTo(0.3);
    expect(rect.y).toBeCloseTo(0.3);
    expect(rect.width).toBeCloseTo(0.3);
    expect(rect.height).toBeCloseTo(0.2);
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  it("moves the whole box when dragged anywhere else", () => {
    const rect = drag(undefined, { x: 10, y: 20 });
    expect(rect.x).toBeCloseTo(0.5);
    expect(rect.width).toBeCloseTo(0.2);
  });

  it("selects the focused box again on Enter or Space", () => {
    for (const key of ["Enter", " "]) {
      const preventDefault = vi.fn();
      box().onKeyDown!({ key, target: element, currentTarget: element, preventDefault });
      expect(preventDefault).toHaveBeenCalled();
    }
    expect(onSelect).toHaveBeenCalledTimes(2);
  });
});
