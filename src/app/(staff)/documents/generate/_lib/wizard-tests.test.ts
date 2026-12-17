import { describe, expect, it } from "vitest";
import { fieldLabel } from "@/lib/labels/field-label";
import { filterTemplates } from "./filter-templates";
import { masterFieldKeys } from "./master-field-keys";
import { missingMasterValues } from "./missing-master-values";
import { toggleId } from "./toggle-id";

describe("toggleId", () => {
  it("adds a missing id and removes a present one", () => {
    expect(toggleId(["a", "b"], "c")).toEqual(["a", "b", "c"]);
    expect(toggleId(["a", "b"], "a")).toEqual(["b"]);
  });
});

describe("fieldLabel", () => {
  it("reads keys as sentences", () => {
    expect(fieldLabel("meeting.venue")).toBe("Meeting venue");
    expect(fieldLabel("meetingVenue")).toBe("Meeting venue");
    expect(fieldLabel("RESOLUTION")).toBe("Resolution");
  });
});

describe("filterTemplates", () => {
  const templates = [
    { name: "Notice of AGM", category: "NOTICE" },
    { name: "Minutes of AGM", category: "MINUTES" },
  ];
  it("filters by category and name", () => {
    expect(filterTemplates(templates, "All", "agm")).toHaveLength(2);
    expect(filterTemplates(templates, "NOTICE", "")).toEqual([templates[0]]);
    expect(filterTemplates(templates, "NOTICE", "minutes")).toEqual([]);
  });
});

describe("masterFieldKeys", () => {
  it("keeps only the keys the company record does not supply, sorted and unique", () => {
    const keys = masterFieldKeys([
      { placeholderKeys: ["company.name", "meeting.venue", "agm.date"] },
      { placeholderKeys: ["meeting.venue", "firm.name"] },
    ]);
    expect(keys).toEqual(["agm.date", "meeting.venue"]);
  });
});

describe("missingMasterValues", () => {
  it("treats blank values as missing", () => {
    expect(missingMasterValues(["a", "b"], { a: "Harbourline boardroom", b: "  " })).toEqual(["b"]);
  });
});

