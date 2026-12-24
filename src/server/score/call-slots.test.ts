import { describe, expect, it } from "vitest";
import { CallSlots } from "./call-slots";

describe("CallSlots", () => {
  it("gives a freed place to the first one waiting", async () => {
    const slots = new CallSlots(1);
    const until = Date.now() + 1_000;
    expect(await slots.take(until)).toBe(true);
    const waiting = [slots.take(until), slots.take(until)];
    slots.release();
    expect(await waiting[0]).toBe(true);
    slots.release();
    expect(await waiting[1]).toBe(true);
  });
  it("lets no one wait past their time, and loses no place over it", async () => {
    const slots = new CallSlots(1);
    await slots.take(0);
    expect(await slots.take(Date.now() + 5)).toBe(false);
    slots.release();
    expect(await slots.take(0)).toBe(true);
  });
});
