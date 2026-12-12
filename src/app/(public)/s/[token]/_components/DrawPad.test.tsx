import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { DrawPad } from "./DrawPad";

// The pad's canvas: a fake 2D context that counts strokes, and a picture that is a valid 600 × 180 PNG header.
const fake = vi.hoisted(() => {
  const state = { strokes: 0, moves: [] as number[][] };
  const context = {
    lineWidth: 0,
    lineCap: "",
    lineJoin: "",
    strokeStyle: "",
    clearRect() {},
    beginPath() {},
    lineTo() {},
    moveTo(x: number, y: number) {
      state.moves.push([x, y]);
    },
    stroke() {
      state.strokes++;
    },
    // Forty pixels, inked only when a stroke was drawn.
    getImageData() {
      return { data: new Uint8ClampedArray(40 * 4).map((_, i) => (i % 4 === 3 && state.strokes > 0 ? 255 : 0)) };
    },
  };
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, 600);
  view.setUint32(20, 180);
  bytes.set([8, 6, 0, 0, 0], 24);
  const url = "data:image/png;base64," + Buffer.from(bytes).toString("base64");
  const canvas = {
    width: 600,
    height: 180,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 90 }),
    getContext: () => context,
    toDataURL: () => url,
  };
  return { state, canvas, url };
});

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  // Refs and state for one call of the pad: the canvas ref is the fake canvas; the rest start from their initial values.
  useRef: (initial: unknown) => ({ current: initial === null ? fake.canvas : initial }),
  useState: (initial: unknown) => [initial, () => undefined],
}));
vi.mock("@/components/ui/mark-dialog-dirty", () => ({ markDialogDirty: vi.fn() }));
vi.mock("@/lib/ui/read-css-token", () => ({ readCssToken: () => "#18181B" }));

describe("DrawPad", () => {
  // One call of the pad, with the events the browser would send.
  function mount(onPicture = vi.fn()) {
    const tree = DrawPad({ kind: "signature", onPicture }) as ReactElement<Record<string, (event: unknown) => void>>;
    const canvas = findElement<Record<string, (event: unknown) => void>>(tree, "canvas")!;
    const undo = findElement<{ onClick(): void }>(tree, Button)!;
    const event = (clientX: number, clientY: number) => ({ clientX, clientY, pointerId: 1, currentTarget: { setPointerCapture: () => undefined } });
    return {
      onPicture,
      tap: () => {
        canvas.props.onPointerDown!(event(10, 10));
        (canvas.props.onPointerUp as () => void)();
      },
      stroke: (from: [number, number], to: [number, number]) => {
        canvas.props.onPointerDown!(event(from[0], from[1]));
        canvas.props.onPointerMove!(event(to[0], to[1]));
        (canvas.props.onPointerUp as () => void)();
      },
      undo: () => undo.props.onClick(),
      canvas,
    };
  }

  it("reports no picture for a tap that draws nothing", () => {
    fake.state.strokes = 0;
    fake.state.moves = [];
    const pad = mount();
    pad.tap();
    expect(pad.onPicture).toHaveBeenLastCalledWith("");
  });

  it("reports the picture once a stroke has enough ink", () => {
    fake.state.strokes = 0;
    fake.state.moves = [];
    const pad = mount();
    pad.stroke([10, 10], [60, 10]);
    expect(pad.onPicture).toHaveBeenLastCalledWith(fake.url);
  });

  it("reports no picture again after undo removes the last stroke", () => {
    fake.state.strokes = 0;
    fake.state.moves = [];
    const pad = mount();
    pad.stroke([10, 10], [60, 10]);
    // The fake canvas keeps its strokes count; a cleared canvas has none.
    fake.state.strokes = 0;
    pad.undo();
    expect(pad.onPicture).toHaveBeenLastCalledWith("");
  });

  it("scales the pointer position to the 600 × 180 bitmap", () => {
    fake.state.strokes = 0;
    fake.state.moves = [];
    const pad = mount();
    pad.stroke([10, 10], [60, 10]);
    // The css box is 300 × 90, so each css pixel is two bitmap pixels across and two down.
    expect(fake.state.moves[0]).toEqual([20, 20]);
  });

  it("tells the dialog about a drawing, so closing asks before it is thrown away", () => {
    fake.state.strokes = 0;
    vi.mocked(markDialogDirty).mockClear();
    const pad = mount();
    pad.tap();
    expect(markDialogDirty).not.toHaveBeenCalled();
    pad.stroke([10, 10], [60, 10]);
    expect(markDialogDirty).toHaveBeenCalledWith(fake.canvas);
  });
});
