import { describe, expect, it } from "vitest";
import { limitSofficeRuns } from "./limit-soffice-runs";

describe("limitSofficeRuns", () => {
  it("runs at most two jobs at once and the rest in order", async () => {
    let running = 0;
    let peak = 0;
    const order: number[] = [];
    const job = (id: number) => async () => {
      running += 1;
      peak = Math.max(peak, running);
      order.push(id);
      await new Promise((resolve) => setTimeout(resolve, 20));
      running -= 1;
      return id;
    };
    const results = await Promise.all([1, 2, 3, 4, 5].map((id) => limitSofficeRuns(job(id))));
    expect(results).toEqual([1, 2, 3, 4, 5]);
    expect(peak).toBe(2);
    expect(order).toEqual([1, 2, 3, 4, 5]);
  });

  it("frees a place when a job fails", async () => {
    await expect(limitSofficeRuns(async () => { throw new Error("no"); })).rejects.toThrow("no");
    await expect(limitSofficeRuns(async () => { throw new Error("no"); })).rejects.toThrow("no");
    expect(await limitSofficeRuns(async () => "fine")).toBe("fine");
  });

  it("hands a freed place to the next in line, so a job arriving at that moment cannot make a third", async () => {
    let running = 0;
    let peak = 0;
    const order: string[] = [];
    const job = (id: string, ms: number) => async () => {
      running += 1;
      peak = Math.max(peak, running);
      order.push(id);
      await new Promise((resolve) => setTimeout(resolve, ms));
      running -= 1;
    };
    const late: Promise<void>[] = [];
    const first = limitSofficeRuns(job("a", 10)).then(() => {
      late.push(limitSofficeRuns(job("late", 5)));
    });
    await Promise.all([first, limitSofficeRuns(job("b", 30)), limitSofficeRuns(job("c", 5))]);
    await Promise.all(late);
    expect(peak).toBe(2);
    expect(order).toEqual(["a", "b", "c", "late"]);
  });
});
