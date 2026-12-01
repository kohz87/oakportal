import { describe, expect, it } from "vitest";
import { sortRows } from "./sort-rows";

interface Row {
  name: string | null;
  n: number | null;
}
const valueOf = (row: Row, key: string) => row[key as keyof Row];

describe("sortRows", () => {
  it("sorts text without regard to capitals", () => {
    const rows = [{ name: "Zeta", n: 1 }, { name: "AI Labs", n: 2 }, { name: "Abzon", n: 3 }];
    expect(sortRows(rows, { key: "name", dir: "asc" }, valueOf).map((row) => row.name)).toEqual(["Abzon", "AI Labs", "Zeta"]);
    expect(sortRows(rows, { key: "name", dir: "desc" }, valueOf).map((row) => row.name)).toEqual(["Zeta", "AI Labs", "Abzon"]);
  });
  it("orders numbers inside text by value", () => {
    const rows = [{ name: "Unit 10", n: 1 }, { name: "Unit 2", n: 2 }];
    expect(sortRows(rows, { key: "name", dir: "asc" }, valueOf).map((row) => row.name)).toEqual(["Unit 2", "Unit 10"]);
  });
  it("sorts numbers by value and keeps empty values last in both directions", () => {
    const rows = [{ name: "a", n: null }, { name: "b", n: 10 }, { name: "c", n: 9 }];
    expect(sortRows(rows, { key: "n", dir: "asc" }, valueOf).map((row) => row.name)).toEqual(["c", "b", "a"]);
    expect(sortRows(rows, { key: "n", dir: "desc" }, valueOf).map((row) => row.name)).toEqual(["b", "c", "a"]);
  });
  it("keeps the order of ties and of an unsorted list, without changing the input", () => {
    const rows = [{ name: "b", n: 1 }, { name: "a", n: 1 }];
    expect(sortRows(rows, { key: "n", dir: "asc" }, valueOf)).toEqual(rows);
    const copy = sortRows(rows, undefined, valueOf);
    expect(copy).toEqual(rows);
    expect(copy).not.toBe(rows);
  });
  it("sorts dates by time", () => {
    const rows = [{ d: new Date("2026-12-01") }, { d: new Date("2026-01-05") }];
    expect(sortRows(rows, { key: "d", dir: "asc" }, (row) => row.d).map((row) => row.d.getMonth())).toEqual([0, 11]);
  });
});
