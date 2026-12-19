import { describe, expect, it } from "vitest";
import { resizeColumns, type ColumnPercents } from "./resize-columns";

const MINS: ColumnPercents = { a: 10, b: 10, c: 10, select: 0 };
const ORDER = ["a", "b", "c"];

describe("resizeColumns", () => {
  it("moves the border with the next column, which gives or takes the width", () => {
    const widths = { a: 30, b: 30, c: 40 };
    expect(resizeColumns(widths, ORDER, "a", 5, MINS)).toEqual({ a: 35, b: 25, c: 40 });
    expect(resizeColumns(widths, ORDER, "a", -5, MINS)).toEqual({ a: 25, b: 35, c: 40 });
    expect(resizeColumns(widths, ORDER, "b", 5, MINS)).toEqual({ a: 30, b: 35, c: 35 });
  });

  it("pairs the last column with the one to its left", () => {
    expect(resizeColumns({ a: 30, b: 30, c: 40 }, ORDER, "c", 5, MINS)).toEqual({ a: 30, b: 25, c: 45 });
  });

  it("stops where the partner reaches its minimum, and where the column itself does", () => {
    const widths = { a: 30, b: 30, c: 40 };
    expect(resizeColumns(widths, ORDER, "a", 100, MINS)).toEqual({ a: 50, b: 10, c: 40 });
    expect(resizeColumns(widths, ORDER, "a", -100, MINS)).toEqual({ a: 10, b: 50, c: 40 });
  });

  it("never touches a column that is not resizable, even when it sits between the pair", () => {
    const widths = { a: 30, select: 5, b: 30, c: 35 };
    const result = resizeColumns(widths, ORDER, "a", 5, { ...MINS, select: 0 });
    expect(result.select).toBe(5);
    expect(result.a).toBe(35);
    expect(result.b).toBe(25);
  });

  it("returns the same object when nothing can move", () => {
    const widths = { a: 30, b: 30, c: 40 };
    expect(resizeColumns(widths, ORDER, "z", 5, MINS)).toBe(widths);
    expect(resizeColumns(widths, ["a"], "a", 5, MINS)).toBe(widths);
    expect(resizeColumns(widths, ORDER, "a", 0, MINS)).toBe(widths);
    expect(resizeColumns(widths, ORDER, "a", Number.NaN, MINS)).toBe(widths);
  });

  it("does not mutate its input and keeps the total and the minimums over many steps", () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const start: ColumnPercents = { a: 25, b: 25, c: 25, d: 25 };
    const order = ["a", "b", "c", "d"];
    const mins: ColumnPercents = { a: 8, b: 8, c: 8, d: 8 };
    let widths: ColumnPercents = start;
    for (let step = 0; step < 200; step++) {
      const key = order[Math.floor(random() * order.length)]!;
      widths = resizeColumns(widths, order, key, (random() - 0.5) * 60, mins);
      const total = Object.values(widths).reduce((sum, value) => sum + value, 0);
      expect(Math.abs(total - 100)).toBeLessThan(0.01);
      for (const k of order) expect(widths[k]!).toBeGreaterThanOrEqual(mins[k]! - 0.001);
    }
    expect(start).toEqual({ a: 25, b: 25, c: 25, d: 25 });
  });
});
