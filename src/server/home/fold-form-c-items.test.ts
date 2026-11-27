import { describe, expect, it } from "vitest";
import { foldFormCItems } from "./fold-form-c-items";
import type { HomeItem } from "./home-item";

const item = (id: string, title: string, companyId: string): HomeItem => ({
  id, source: "week-deadline", title, context: "Due Friday", href: "/deadlines?deadline=" + id, tone: "amber",
  companyId, companyName: "Kopi Lane Holdings", dayKey: "2026-11-27", pill: null, scoreDrafted: false,
});

describe("foldFormCItems", () => {
  it("links the folded row to the Form C list, not to one client's deadline", () => {
    const [folded] = foldFormCItems([item("d1", "Form C · Kopi Lane", "c1"), item("d2", "Form C · Harbourline Logistics", "c2")]);
    expect(folded?.title).toBe("Form C · 2 clients");
    expect(folded?.href).toBe("/deadlines?view=table&status=OPEN&rules=SG_FORM_C");
    expect(folded?.companyId).toBeNull();
  });

  it("leaves a single Form C deadline as it is", () => {
    const only = item("d1", "Form C · Kopi Lane", "c1");
    expect(foldFormCItems([only])).toEqual([only]);
  });
});
