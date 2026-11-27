import { describe, expect, it } from "vitest";
import { MERGE_BUSY_MESSAGE, acquireMergeSlot } from "./merge-worker-slot";

describe("acquireMergeSlot", () => {
  it("runs one at a time, in arrival order, and frees the slot on release", async () => {
    const order: string[] = [];
    const first = await acquireMergeSlot();
    const second = acquireMergeSlot().then((release) => {
      order.push("second");
      return release;
    });
    const third = acquireMergeSlot().then((release) => {
      order.push("third");
      return release;
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(order).toEqual([]);
    first();
    first(); // releasing twice must not free the slot for two waiters
    const releaseSecond = await second;
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(order).toEqual(["second"]);
    releaseSecond();
    (await third)();
    (await acquireMergeSlot())();
  });

  it("gives a busy message when the wait runs out, and the timed-out waiter does not take the slot later", async () => {
    const held = await acquireMergeSlot();
    await expect(acquireMergeSlot(30)).rejects.toThrow(MERGE_BUSY_MESSAGE);
    held();
    const next = await acquireMergeSlot(30);
    next();
  });
});
