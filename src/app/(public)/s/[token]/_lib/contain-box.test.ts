import { describe, expect, it } from "vitest";
import { containBox } from "./contain-box";

describe("containBox", () => {
  it("fits a wide picture to the width and centres it vertically", () => {
    const box = containBox(1200, 300, 600, 180);
    expect(box.x).toBeCloseTo(0);
    expect(box.y).toBeCloseTo(15);
    expect(box.width).toBeCloseTo(600);
    expect(box.height).toBeCloseTo(150);
  });

  it("fits a square to the height and centres it horizontally", () => {
    const box = containBox(100, 100, 600, 180);
    expect(box.x).toBeCloseTo(210);
    expect(box.y).toBeCloseTo(0);
    expect(box.width).toBeCloseTo(180);
    expect(box.height).toBeCloseTo(180);
  });
});
