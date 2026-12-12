import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FIELD_PRESETS } from "../_lib/field-presets";
import { FieldCanvas, type FieldCanvasProps } from "./FieldCanvas";

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef: (initial: unknown) => ({ current: initial }),
}));

// The page's own handlers, called with made-up events (there is no DOM here).
describe("FieldCanvas", () => {
  const onPlace = vi.fn();
  const onSelect = vi.fn();
  const onPlaceCentre = vi.fn();
  const page = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 200 }) };
  const emptySpot = { closest: () => null };

  const canvas = (extra: Partial<FieldCanvasProps> = {}) =>
    (
      FieldCanvas({
        src: "x",
        pageNumber: 1,
        id: "wizard-page",
        fields: [],
        signers: [],
        selectedKey: null,
        tool: FIELD_PRESETS[0]!,
        onPlace,
        onPlaceCentre,
        onSelect,
        onRect: vi.fn(),
        onCommit: vi.fn(),
        ...extra,
      }) as ReactElement<Record<string, (event: unknown) => void>>
    ).props;
  const tap = (props: ReturnType<typeof canvas>, to = { x: 50, y: 100 }, target: unknown = emptySpot) => {
    const at = { pointerId: 1, target, currentTarget: page };
    props.onPointerDown!({ ...at, clientX: 50, clientY: 100 });
    props.onPointerUp!({ ...at, clientX: to.x, clientY: to.y });
  };

  beforeEach(() => vi.clearAllMocks());

  it("places the armed field where the page is tapped", () => {
    tap(canvas());
    const rect = onPlace.mock.calls[0]![0];
    expect(rect.x).toBeCloseTo(0.35);
    expect(rect.y).toBeCloseTo(0.465);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("does not place on a swipe or on a tap on a field", () => {
    tap(canvas(), { x: 50, y: 130 });
    tap(canvas(), undefined, { closest: () => ({}) });
    expect(onPlace).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("lets go of the selected field on an empty tap when nothing is armed", () => {
    tap(canvas({ tool: null, selectedKey: "1" }));
    expect(onSelect).toHaveBeenCalledWith(null);
    expect(onPlace).not.toHaveBeenCalled();
  });

  it("places by Enter only on the page itself with a field armed, and only then says so", () => {
    const enter = (props: ReturnType<typeof canvas>, target: unknown = page) =>
      props.onKeyDown!({ key: "Enter", target, currentTarget: page, preventDefault: vi.fn() });
    enter(canvas());
    enter(canvas(), emptySpot);
    enter(canvas({ tool: null }));
    expect(onPlaceCentre).toHaveBeenCalledTimes(1);
    expect(canvas()["aria-label"]).toBe("Page 1. Press Enter to place the chosen field");
    expect(canvas({ tool: null })["aria-label"]).toBe("Page 1");
    expect(canvas().id).toBe("wizard-page");
  });
});
