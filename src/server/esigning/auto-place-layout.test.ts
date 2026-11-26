import { describe, expect, it } from "vitest";
import { autoPlaceLayout } from "./auto-place-layout";

describe("autoPlaceLayout", () => {
  it("returns nothing without signers", () => {
    expect(autoPlaceLayout(0)).toEqual([]);
  });

  it("stacks one signature and date per signer, inside the page", () => {
    const blocks = autoPlaceLayout(3);
    expect(blocks).toHaveLength(3);
    for (const block of blocks) {
      for (const rect of [block.signature, block.date]) {
        expect(rect.xPercent).toBeGreaterThanOrEqual(0);
        expect(rect.yPercent + rect.heightPercent).toBeLessThanOrEqual(1);
        expect(rect.xPercent + rect.widthPercent).toBeLessThanOrEqual(1);
      }
    }
    const ys = blocks.map((block) => block.signature.yPercent);
    expect(ys[0]).toBeLessThan(ys[1] ?? 0);
    expect(ys[1]).toBeLessThan(ys[2] ?? 0);
  });

  it("keeps rows from overlapping when many signers share the block", () => {
    const blocks = autoPlaceLayout(8);
    for (let index = 1; index < blocks.length; index += 1) {
      const previous = blocks[index - 1]!.signature;
      const current = blocks[index]!.signature;
      expect(previous.yPercent + previous.heightPercent).toBeLessThanOrEqual(current.yPercent);
    }
  });
});
