import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { mapWithLimit } from "./map-with-limit";

const turns = async (count: number) => {
  for (let turn = 0; turn < count; turn += 1) await Promise.resolve();
};

describe("mapWithLimit", () => {
  it("gives every result in order, as many at once as allowed and never more", async () => {
    await fc.assert(fc.asyncProperty(fc.array(fc.nat(9), { maxLength: 30 }), fc.integer({ min: 1, max: 8 }), async (items, limit) => {
      let [now, most] = [0, 0];
      const results = await mapWithLimit(items, limit, async (item) => {
        now += 1;
        most = Math.max(most, now);
        await turns(item + 1);
        now -= 1;
        return item * 2;
      });
      expect(results).toEqual(items.map((item) => item * 2));
      expect(most).toBe(Math.min(limit, items.length));
    }));
  });

  it("throws the first error and starts nothing after it", async () => {
    const started: number[] = [];
    const work = async (item: number) => {
      started.push(item);
      await turns(1);
      if (item === 1) throw new Error("ZZ");
      await turns(5);
    };
    await expect(mapWithLimit([0, 1, 2, 3], 2, work)).rejects.toThrow("ZZ");
    await turns(20);
    expect(started).toEqual([0, 1]);
    await expect(mapWithLimit([1], 0, work)).rejects.toThrow(RangeError);
  });
});
