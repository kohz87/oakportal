import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { buildTriggerBody, type TriggerPayload } from "./build-trigger-body";
import { SCORE_BODY_KINDS } from "./trigger-body-kinds";
import { SCORE_TRIGGER_KINDS } from "./trigger-kinds";
import { clipText } from "./clip-text";

const build = (payload: TriggerPayload) => buildTriggerBody(payload, "HAND_COMPANY");

describe("buildTriggerBody", () => {
  it.each(SCORE_TRIGGER_KINDS)("puts the fixed word for %s in the body as kind", (kind) => {
    const parsed = JSON.parse(buildTriggerBody({ ref: "Kopi Lane Holdings", title: "Task" }, kind)) as { kind: string };
    expect(parsed.kind).toBe(SCORE_BODY_KINDS[kind]);
    expect(parsed.kind).toMatch(/^[a-z_]+$/);
  });

  it("uses exactly the six words the Score template branches on, plus vault_document", () => {
    expect(Object.values(SCORE_BODY_KINDS).sort()).toEqual(
      ["ask", "declined_envelope", "hand_company", "intake_item", "overdue_deadlines", "pipeline_step", "vault_document"],
    );
  });

  it("sends only kind, ref, title, link and details", () => {
    const body = build({
      ref: " Kopi Lane Holdings ",
      title: "Company summary",
      link: "https://oakportal.example.test/companies/c123",
      details: ["Open deadlines: 3", ""],
    });
    expect(JSON.parse(body)).toEqual({
      kind: "hand_company",
      ref: "Kopi Lane Holdings",
      title: "Company summary",
      link: "https://oakportal.example.test/companies/c123",
      details: ["Open deadlines: 3"],
    });
  });

  it("adds recordId (a plain id) when given, before link", () => {
    const body = build({ ref: "Kopi Lane Holdings", title: "Task", recordId: "cm0task123", link: "https://oakportal.example.test/tasks/cm0task123" });
    expect(Object.keys(JSON.parse(body))).toEqual(["kind", "ref", "title", "recordId", "link", "details"]);
    expect(JSON.parse(body).recordId).toBe("cm0task123");
  });

  it("exempts only recordId from the ID-number check", () => {
    // Lowercase hex that happens to read as an ID number (f + 7 digits + a letter at the end).
    const lookalike = "ask_00af1234567a";
    expect(JSON.parse(build({ ref: "Ask Score", title: "Question", recordId: lookalike })).recordId).toBe(lookalike);
    for (const field of ["ref", "title"] as const) {
      expect(() => build({ ref: "Ask Score", title: "Question", recordId: "cm0task123", [field]: lookalike.slice(7) })).toThrow(ValidationError);
    }
    expect(() => build({ ref: "Ask Score", title: "Question", details: [lookalike.slice(7)] })).toThrow(ValidationError);
    expect(() => build({ ref: "Ask Score", title: "Question", recordId: "whsec_abc" })).toThrow(ValidationError);
  });

  it("omits link when none is given", () => {
    expect(JSON.parse(build({ ref: "Harbourline Logistics", title: "Overdue" }))).toEqual({
      kind: "hand_company",
      ref: "Harbourline Logistics",
      title: "Overdue",
      details: [],
    });
  });

  it("refuses an NRIC-shaped ID number", () => {
    expect(() => build({ ref: "Mei Ling Tan", title: "Contact", details: ["ID S1234567D"] })).toThrow(
      ValidationError,
    );
  });

  it("refuses a Score secret pasted into content", () => {
    expect(() => build({ ref: "x", title: "whsec_abc" })).toThrow(ValidationError);
  });

  it("cuts long text and keeps at most 40 detail lines", () => {
    const body = JSON.parse(
      build({ ref: "r".repeat(300), title: "t", details: Array.from({ length: 60 }, () => "d") }),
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
