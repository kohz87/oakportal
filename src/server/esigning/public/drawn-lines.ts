import { multiplyMatrix, type Matrix } from "./multiply-matrix";

type Corners = [number, number][];

// The lines a page draws (a rule to sign on, the border of a table), each as its four corners in the page's own space, from the drawing steps pdf.js lists. Of a shape that is more
// than a line, its edges count: what stands inside a frame is not on it.
export function drawnLines(steps: readonly number[], values: readonly (readonly unknown[] | null)[], ops: Readonly<Record<string, number>>): Corners[] {
  const lines: Corners[] = [];
  const kept: Matrix[] = [];
  let now: Matrix = [1, 0, 0, 1, 0, 0];
  steps.forEach((step, index) => {
    const value = values[index] ?? [];
    if (step === ops.save) kept.push(now);
    else if (step === ops.restore || step === ops.paintFormXObjectEnd) now = kept.pop() ?? now;
    else if (step === ops.transform) now = multiplyMatrix(now, value as unknown as Matrix);
    else if (step === ops.paintFormXObjectBegin) {
      kept.push(now);
      if (value[0]) now = multiplyMatrix(now, value[0] as Matrix);
    } else if (step === ops.constructPath && value[0] !== ops.endPath && value[2]) {
      const [x0, y0, x1, y1] = Array.from({ length: 4 }, (_one, at) => (value[2] as ArrayLike<number>)[at]!) as [number, number, number, number];
      const thin = 3;
      const boxes = y1 - y0 <= thin || x1 - x0 <= thin ? [[x0, y0, x1, y1]] : [[x0, y0, x1, y0], [x0, y1, x1, y1], [x0, y0, x0, y1], [x1, y0, x1, y1]];
      // The path has no thickness of its own.
      const place = (x: number, y: number): [number, number] => [now[0] * x + now[2] * y + now[4], now[1] * x + now[3] * y + now[5]];
      for (const [a, b, c, d] of boxes as [number, number, number, number][]) lines.push([place(a - 0.5, b - 0.5), place(c + 0.5, b - 0.5), place(a - 0.5, d + 0.5), place(c + 0.5, d + 0.5)]);
    }
  });
  return lines;
}
