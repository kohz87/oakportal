import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { readClampedPage } from "./read-clamped-page";

describe("readClampedPage", () => {
  it("never gives an empty page of a list that has rows, and reads twice only past the end", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 1000 }), fc.integer({ min: 0, max: 500 }), fc.integer({ min: 1, max: 60 }), async (asked, total, size) => {
        let reads = 0;
        const found = await readClampedPage(asked, size, async (page) => {
          reads += 1;
          return { total, rows: Math.max(0, Math.min(size, total - (page - 1) * size)) };
        });
        if (total > 0) expect(found.rows).toBeGreaterThan(0);
        else expect(found.page).toBe(1);
        expect(reads).toBe(found.page === asked ? 1 : 2);
      }),
    );
  });
});
