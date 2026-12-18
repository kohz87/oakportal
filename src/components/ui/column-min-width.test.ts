import { describe, expect, it } from "vitest";
import { columnMinWidth } from "./column-min-width";

describe("columnMinWidth", () => {
  it("gives the select column its tick-box width", () => {
    expect(columnMinWidth("select", undefined)).toBe(56);
  });
  it("turns a rem width into px", () => {
    expect(columnMinWidth("a", { a: "7.5rem" })).toBe(120);
    expect(columnMinWidth("open", { open: "0rem" })).toBe(0);
  });
  it("gives a text column its weight as a minimum of 120px", () => {
    expect(columnMinWidth("a", { a: 29 })).toBe(120);
    expect(columnMinWidth("a", {})).toBe(120);
  });
  it("uses the smaller minimums for numbers and no-wrap columns that have no width", () => {
    expect(columnMinWidth("a", undefined, { numeric: true })).toBe(88);
    expect(columnMinWidth("a", undefined, { width: "nowrap" })).toBe(112);
    expect(columnMinWidth("a", undefined, { width: "grow" })).toBe(120);
  });
});
