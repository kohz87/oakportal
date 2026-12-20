import { describe, expect, it } from "vitest";
import type { FormPage } from "./plan-form-pages";
import { pickCurrentPage } from "./pick-current-page";

function page(key: string | null, visible = true): FormPage {
  return { key, title: null, fields: [], visible };
}

describe("pickCurrentPage", () => {
  it("an unknown key opens the first visible page", () => {
    expect(pickCurrentPage([page(null, false), page("p2"), page("p3")], "nope", -1)).toBe(1);
  });
  it("a hidden page moves to the next visible page", () => {
    expect(pickCurrentPage([page(null), page("p2", false), page("p3")], "p2", -1)).toBe(2);
  });
  it("a hidden last page moves to the previous visible page", () => {
    expect(pickCurrentPage([page(null), page("p2"), page("p3", false)], "p3", -1)).toBe(1);
  });
  it("a page past the stop opens the stop page", () => {
    expect(pickCurrentPage([page(null), page("p2"), page("p3")], "p3", 1)).toBe(1);
  });
  it("no stop (-1) leaves the page unchanged", () => {
    expect(pickCurrentPage([page(null), page("p2"), page("p3")], "p3", -1)).toBe(2);
  });
  it("all pages hidden gives 0", () => {
    expect(pickCurrentPage([page(null, false), page("p2", false)], "p2", -1)).toBe(0);
  });
  it("null means the first page", () => {
    expect(pickCurrentPage([page(null), page("p2")], null, -1)).toBe(0);
  });
});
