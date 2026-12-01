import { describe, expect, it } from "vitest";
import { describeEmpty } from "./describe-empty";

const firstRun = { title: "No companies to show", hint: "Add a company to start." };

describe("describeEmpty", () => {
  it("uses the first-use text when nothing is searched or filtered", () => {
    expect(describeEmpty({ noun: "companies", search: "  ", filters: [], firstRun })).toEqual({ ...firstRun, filtered: false, clearLabel: "" });
  });
  it("names the search and offers Clear search", () => {
    const empty = describeEmpty({ noun: "contacts", search: "zzqq", firstRun });
    expect(empty.title).toBe("No contacts match “zzqq”");
    expect(empty.filtered).toBe(true);
    expect(empty.clearLabel).toBe("Clear search");
    expect(empty.hint).not.toMatch(/spell/i);
  });
  it("names a filter alone", () => {
    const empty = describeEmpty({ noun: "companies", filters: ["Stage: Onboarding"], firstRun });
    expect(empty.title).toBe("No companies match Stage: Onboarding");
    expect(empty.clearLabel).toBe("Clear filter");
  });
  it("names the search and every filter together", () => {
    const empty = describeEmpty({ noun: "tasks", search: "pte", filters: ["Status: Open", "Owner: Mei"], firstRun });
    expect(empty.title).toBe("No tasks match “pte”, Status: Open and Owner: Mei");
    expect(empty.clearLabel).toBe("Clear search and filters");
    expect(empty.hint).toBe("Clear them to see the full list again.");
  });
});
