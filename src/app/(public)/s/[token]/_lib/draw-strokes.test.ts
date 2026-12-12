import { describe, expect, it } from "vitest";
import { drawStrokes } from "./draw-strokes";

// A fake 2D context that records the calls it gets, in order.
function recorder() {
  const calls: unknown[][] = [];
  const context = {
    clearRect: (...args: unknown[]) => calls.push(["clearRect", ...args]),
    beginPath: () => calls.push(["beginPath"]),
    moveTo: (...args: unknown[]) => calls.push(["moveTo", ...args]),
    lineTo: (...args: unknown[]) => calls.push(["lineTo", ...args]),
    stroke: () => calls.push(["stroke"]),
    lineWidth: 0,
    lineCap: "",
    lineJoin: "",
    strokeStyle: "",
  };
  return { context: context as unknown as CanvasRenderingContext2D, calls, style: context };
}

describe("drawStrokes", () => {
  it("clears the 600 × 180 pad and strokes each stroke of two or more points", () => {
    const { context, calls, style } = recorder();
    drawStrokes(context, [[{ x: 1, y: 2 }, { x: 3, y: 4 }]], "#18181B");
    expect(calls[0]).toEqual(["clearRect", 0, 0, 600, 180]);
    expect(calls).toContainEqual(["moveTo", 1, 2]);
    expect(calls).toContainEqual(["lineTo", 3, 4]);
    expect(calls.at(-1)).toEqual(["stroke"]);
    expect(style).toMatchObject({ lineWidth: 2.5, lineCap: "round", lineJoin: "round", strokeStyle: "#18181B" });
  });

  it("draws nothing for a stroke of one point", () => {
    const { context, calls } = recorder();
    drawStrokes(context, [[{ x: 1, y: 2 }]], "#000");
    expect(calls.some((call) => call[0] === "stroke")).toBe(false);
  });
});
