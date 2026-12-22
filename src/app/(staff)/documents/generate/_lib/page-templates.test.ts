import { describe, expect, it } from "vitest";
import { pageTemplates } from "./page-templates";

const TEMPLATES = Array.from({ length: 45 }, (_, i) => ({ id: "t" + (i + 1), name: "ZZ UX TEST Template " + (i + 1), category: i < 30 ? "CORPORATE" : "TAX" }));

describe("pageTemplates", () => {
  it("cuts 20 to a page and counts all that match", () => {
    const second = pageTemplates(TEMPLATES, "All", "", false, [], 2);
    expect(second.total).toBe(45);
    expect(second.rows.map((t) => t.id)).toEqual(TEMPLATES.slice(20, 40).map((t) => t.id));
  });
  it("moves a page past the end to the last page", () => {
    const view = pageTemplates(TEMPLATES, "All", "", false, [], 9);
    expect(view.page).toBe(3);
    expect(view.rows).toHaveLength(5);
  });
  it("filters by category and search before cutting", () => {
    expect(pageTemplates(TEMPLATES, "TAX", "", false, [], 1).total).toBe(15);
    expect(pageTemplates(TEMPLATES, "All", "Template 4", false, [], 1).total).toBe(7);
  });
  it("shows only the chosen templates in the Selected view, whatever page they were on", () => {
    const view = pageTemplates(TEMPLATES, "All", "", true, ["t41", "t3"], 1);
    expect(view.rows.map((t) => t.id)).toEqual(["t3", "t41"]);
    expect(view.total).toBe(2);
  });
});
