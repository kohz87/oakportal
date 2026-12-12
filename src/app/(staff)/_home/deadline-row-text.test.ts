import { describe, expect, it } from "vitest";
import type { HomeItem } from "@/server/home/home-item";
import { deadlineRowText } from "./deadline-row-text";
import { needAFixRow } from "./need-a-fix-row";

const base: HomeItem = {
  id: "deadline-d1",
  source: "overdue-deadline",
  title: "Kopi Lane Holdings Pte. Ltd. · Annual general meeting (AGM)",
  context: "Corporate Secretarial Services · was due 30 Jun 2026",
  href: "/deadlines",
  tone: "red",
  companyId: "c1",
  companyName: "Kopi Lane Holdings Pte. Ltd.",
  dayKey: "2026-06-30",
  pill: null,
  scoreDrafted: false,
  filing: { rule: "Annual general meeting (AGM)", periodKey: "FY2025", ruleCode: "SG_AGM_DUE" },
};

// The filing first, then for whom and when it is due, on the Home deadline rows and the Need a fix row.
describe("deadlineRowText", () => {
  it("puts a late filing first, then for whom and when it was due", () => {
    expect(deadlineRowText(base)).toEqual({ title: "AGM, FY 2025", context: "Was due 30 Jun 2026 · Kopi Lane Holdings" });
  });

  it("says Due for a filing this week", () => {
    expect(deadlineRowText({ ...base, source: "week-deadline", dayKey: "2026-12-14" })!.context).toBe("Due 14 Dec 2026 · Kopi Lane Holdings");
  });

  it("drops the period when there is none, and the company when there is none", () => {
    const row = deadlineRowText({ ...base, companyName: null, filing: { rule: "Annual general meeting (AGM)", periodKey: null, ruleCode: "SG_AGM_DUE" } });
    expect(row).toEqual({ title: "AGM", context: "Was due 30 Jun 2026" });
  });

  it("has no text for the folded Form C row or a row without a filing", () => {
    expect(deadlineRowText({ ...base, folded: true })).toBeNull();
    expect(deadlineRowText({ ...base, filing: undefined })).toBeNull();
  });
});

describe("needAFixRow", () => {
  it("opens a late filing with the filing-first lines", () => {
    expect(needAFixRow(base)).toEqual({ action: "Open", title: "AGM, FY 2025", context: "Was due 30 Jun 2026 · Kopi Lane Holdings" });
  });

  it("fixes anything else with its own lines", () => {
    expect(needAFixRow({ ...base, source: "overdue-task", filing: undefined })).toEqual({ action: "Fix", title: base.title, context: base.context });
  });
});
