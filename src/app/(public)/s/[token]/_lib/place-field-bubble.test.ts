import { describe, expect, it } from "vitest";
import { placeFieldBubble } from "./place-field-bubble";

const page = { width: 1000, height: 1000 };
const size = { width: 140, height: 60 };
const base = { id: "f", x: 0.1, y: 0.2, width: 0.3, height: 0.05 };
const num = (value: unknown) => parseFloat(String(value));

describe("placeFieldBubble", () => {
  it("sits right of the box, centred on it", () => {
    const { side, style } = placeFieldBubble({ field: base, page, size });
    expect(side).toBe("right");
    expect(num(style.left)).toBeCloseTo(41.2);
    expect(num(style.top)).toBeCloseTo(19.5);
  });

  it("flips to the left when the right edge is too near", () => {
    const { side, style } = placeFieldBubble({ field: { ...base, x: 0.65 }, page, size });
    expect(side).toBe("left");
    expect(num(style.left)).toBeCloseTo(49.4);
    expect(num(style.top)).toBeCloseTo(19.5);
  });

  it("flips to the left on a phone's page for a box near the right edge", () => {
    const { side, style } = placeFieldBubble({
      field: { ...base, x: 0.6, y: 0.4, height: 0.06 },
      page: { width: 328, height: 464 },
      size,
    });
    expect(side).toBe("left");
    expect(num(style.left)).toBeCloseTo(12.439, 1);
  });

  it("goes above a box with no room at either side", () => {
    const { side, style } = placeFieldBubble({ field: { ...base, x: 0.05, width: 0.9 }, page, size });
    expect(side).toBe("above");
    expect(num(style.left)).toBeCloseTo(5);
    expect(num(style.bottom)).toBeCloseTo(81.2);
    expect(style.top).toBeUndefined();
  });

  it("goes below when there is no room above either", () => {
    const { side, style } = placeFieldBubble({
      field: { ...base, x: 0.05, width: 0.9, y: 0.02 },
      page,
      size,
    });
    expect(side).toBe("below");
    expect(num(style.left)).toBeCloseTo(5);
    expect(num(style.top)).toBeCloseTo(8.2);
  });

  it("goes above a centred box on a phone's page", () => {
    const { side, style } = placeFieldBubble({
      field: { ...base, x: 0.35, y: 0.4, height: 0.06 },
      page: { width: 328, height: 464 },
      size,
    });
    expect(side).toBe("above");
    expect(num(style.left)).toBeCloseTo(35);
  });

  it("covers no other box on the right", () => {
    const others = [base, { id: "g", x: 0.45, y: 0.2, width: 0.2, height: 0.05 }];
    const { side, style } = placeFieldBubble({ field: base, others, page, size });
    expect(side).toBe("above");
    expect(num(style.left)).toBeCloseTo(10);
    expect(num(style.bottom)).toBeCloseTo(81.2);
  });

  it("takes the first clear gap when every side is taken", () => {
    const field = { ...base, x: 0, width: 1 };
    const others = [
      { id: "a", x: 0, y: 0.12, width: 1, height: 0.05 },
      { id: "b", x: 0, y: 0.27, width: 1, height: 0.05 },
    ];
    const { side, style } = placeFieldBubble({ field, others, page, size });
    expect(side).toBe("clear");
    expect(num(style.left)).toBeCloseTo(0);
    expect(num(style.top)).toBeCloseTo(32);
  });

  it("keeps clear of the current box's ring in a clear gap below it", () => {
    const field = { ...base, x: 0, width: 1 };
    const others = [
      { id: "a", x: 0, y: 0.12, width: 1, height: 0.05 },
      // Leaves 65px under the field: room for the guide, but not for the guide and its gap.
      { id: "b", x: 0, y: 0.315, width: 1, height: 0.05 },
    ];
    const { side, style } = placeFieldBubble({ field, others, page, size });
    expect(side).toBe("clear");
    expect(num(style.top)).toBeCloseTo(36.5);
  });

  it("keeps clear of the current box's ring in a clear gap above it", () => {
    const field = { ...base, x: 0, width: 1, y: 0.9 };
    const others = [{ id: "a", x: 0, y: 0.78, width: 1, height: 0.055 }];
    const { side, style } = placeFieldBubble({ field, others, page, size });
    expect(side).toBe("clear");
    expect(num(style.bottom)).toBeCloseTo(22);
  });

  it("stays on the page beside a box at the very top", () => {
    const { side, style } = placeFieldBubble({ field: { ...base, y: 0 }, page, size });
    expect(side).toBe("right");
    expect(num(style.top)).toBeCloseTo(0);
  });

  it("places by the measured size", () => {
    const { side, style } = placeFieldBubble({ field: base, page, size: { width: 700, height: 60 } });
    expect(side).toBe("above");
    expect(num(style.left)).toBeCloseTo(10);
  });

  it("estimates a size before anything is measured", () => {
    const { side, style } = placeFieldBubble({ field: base });
    expect(side).toBe("right");
    expect(num(style.left)).toBeCloseTo(42);
  });
});
