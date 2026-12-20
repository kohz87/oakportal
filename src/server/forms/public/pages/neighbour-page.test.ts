import { describe, expect, it } from "vitest";
import type { FormPage } from "./plan-form-pages";
import { neighbourPage } from "./neighbour-page";

function page(key: string | null, visible = true): FormPage {
  return { key, title: null, fields: [], visible };
}

const PAGES = [page(null), page("p2", false), page("p3"), page("p4"), page("p5", false)];

describe("neighbourPage", () => {
  it("skips a hidden middle page in both directions", () => {
    expect(neighbourPage(PAGES, 0, "next")).toBe(2);
    expect(neighbourPage(PAGES, 3, "back")).toBe(2);
  });
  it("gives null before the first and after the last visible page", () => {
    expect(neighbourPage(PAGES, 0, "back")).toBeNull();
    expect(neighbourPage(PAGES, 3, "next")).toBeNull();
  });
  it("starts from a hidden page", () => {
    expect(neighbourPage(PAGES, 1, "next")).toBe(2);
  });
});
