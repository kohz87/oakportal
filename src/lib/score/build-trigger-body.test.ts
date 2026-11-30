import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { buildTriggerBody } from "./build-trigger-body";
import { clipText } from "./clip-text";

describe("buildTriggerBody", () => {
  it("sends only ref, title, link and details", () => {
    const body = buildTriggerBody({
      ref: " Kopi Lane Holdings ",
      title: "Company summary",
      link: "https://oakportal.example.test/companies/c123",
      details: ["Open deadlines: 3", ""],
    });
    expect(JSON.parse(body)).toEqual({
      ref: "Kopi Lane Holdings",
      title: "Company summary",
      link: "https://oakportal.example.test/companies/c123",
      details: ["Open deadlines: 3"],
    });
  });

  it("adds recordId (a plain id) when given, before link", () => {
    const body = buildTriggerBody({ ref: "Kopi Lane Holdings", title: "Task", recordId: "cm0task123", link: "https://oakportal.example.test/tasks/cm0task123" });
    expect(Object.keys(JSON.parse(body))).toEqual(["ref", "title", "recordId", "link", "details"]);
    expect(JSON.parse(body).recordId).toBe("cm0task123");
  });

  it("exempts only recordId from the ID-number check", () => {
    // Lowercase hex that happens to read as an ID number (f + 7 digits + a letter at the end).
    const lookalike = "ask_00af1234567a";
    expect(JSON.parse(buildTriggerBody({ ref: "Ask Score", title: "Question", recordId: lookalike })).recordId).toBe(lookalike);
    for (const field of ["ref", "title"] as const) {
      expect(() => buildTriggerBody({ ref: "Ask Score", title: "Question", recordId: "cm0task123", [field]: lookalike.slice(7) })).toThrow(ValidationError);
    }
    expect(() => buildTriggerBody({ ref: "Ask Score", title: "Question", details: [lookalike.slice(7)] })).toThrow(ValidationError);
    expect(() => buildTriggerBody({ ref: "Ask Score", title: "Question", recordId: "whsec_abc" })).toThrow(ValidationError);
  });

  it("omits link when none is given", () => {
    expect(JSON.parse(buildTriggerBody({ ref: "Harbourline Logistics", title: "Overdue" }))).toEqual({
      ref: "Harbourline Logistics",
      title: "Overdue",
      details: [],
    });
  });

  it("refuses an NRIC-shaped ID number", () => {
    expect(() => buildTriggerBody({ ref: "Mei Ling Tan", title: "Contact", details: ["ID S1234567D"] })).toThrow(
      ValidationError,
    );
  });

  it("refuses a Score secret pasted into content", () => {
    expect(() => buildTriggerBody({ ref: "x", title: "whsec_abc" })).toThrow(ValidationError);
  });

  it("cuts long text and keeps at most 40 detail lines", () => {
    const body = JSON.parse(
      buildTriggerBody({ ref: "r".repeat(300), title: "t", details: Array.from({ length: 60 }, () => "d") }),
    ) as { ref: string; details: string[] };
    expect(body.ref.length).toBe(120);
    expect(body.ref.endsWith("…")).toBe(true);
    expect(body.details).toHaveLength(40);
  });
});

describe("clipText", () => {
  it("keeps short text and trims it", () => {
    expect(clipText("  hi  ", 10)).toBe("hi");
  });

  it("does not split a surrogate pair", () => {
    expect(clipText("ab😀cd", 4)).toBe("ab😀…");
  });
});
