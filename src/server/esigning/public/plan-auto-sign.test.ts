import { describe, expect, it } from "vitest";
import { planAutoSign } from "./plan-auto-sign";

const field = (id: string, type: string, required = false) => ({ id, type, required });

describe("planAutoSign", () => {
  it("counts the signature, initials and date boxes it will fill", () => {
    const plan = planAutoSign(
      [{ fileName: "ZZ UX TEST Share transfer.pdf", fields: [field("s1", "SIGNATURE"), field("i1", "INITIALS"), field("d1", "DATE_SIGNED")] }],
      true,
    );
    expect(plan.signatureIds).toEqual(["s1"]);
    expect(plan.initialsIds).toEqual(["i1"]);
    expect(plan.dateCount).toBe(1);
    expect(plan.boxCount).toBe(2);
    expect(plan.documents).toEqual(["ZZ UX TEST Share transfer.pdf"]);
  });

  it("does not count a date box as something left", () => {
    const plan = planAutoSign([{ fileName: "a.pdf", fields: [field("s1", "SIGNATURE"), field("d1", "DATE_SIGNED")] }], false);
    expect(plan.requiredLeft).toBe(0);
    expect(plan.optionalLeft).toBe(0);
    expect(plan.finishesNow).toBe(true);
  });

  it("keeps finishing possible when only optional text is left", () => {
    const plan = planAutoSign([{ fileName: "a.pdf", fields: [field("s1", "SIGNATURE"), field("t1", "TEXT", false)] }], false);
    expect(plan.optionalLeft).toBe(1);
    expect(plan.finishesNow).toBe(true);
  });

  it("blocks finishing when a required tick box is left", () => {
    const plan = planAutoSign([{ fileName: "a.pdf", fields: [field("s1", "SIGNATURE"), field("c1", "CHECKBOX", true)] }], false);
    expect(plan.requiredLeft).toBe(1);
    expect(plan.finishesNow).toBe(false);
  });

  it("counts name, company and title as text, so required ones block finishing", () => {
    const plan = planAutoSign(
      [{ fileName: "a.pdf", fields: [field("n", "NAME", true), field("c", "COMPANY"), field("t", "TITLE", true)] }],
      false,
    );
    expect(plan.requiredLeft).toBe(2);
    expect(plan.optionalLeft).toBe(1);
  });

  it("blocks finishing when there are initials boxes but no saved initials", () => {
    const plan = planAutoSign([{ fileName: "a.pdf", fields: [field("s1", "SIGNATURE"), field("i1", "INITIALS")] }], false);
    expect(plan.initialsIds).toEqual([]);
    expect(plan.requiredLeft).toBe(1);
    expect(plan.finishesNow).toBe(false);
  });

  it("handles a signature-only envelope", () => {
    const plan = planAutoSign([{ fileName: "a.pdf", fields: [field("s1", "SIGNATURE")] }], false);
    expect(plan).toMatchObject({ signatureIds: ["s1"], initialsIds: [], boxCount: 1, finishesNow: true });
  });

  it("does not count what the saved progress already holds", () => {
    const fields = [field("s1", "SIGNATURE"), field("t1", "TEXT", true), field("o1", "TEXT"), field("c1", "CHECKBOX", true), field("i1", "INITIALS")];
    const plan = planAutoSign([{ fileName: "a.pdf", fields }], false, {
      fields: { t1: "ZZ UX TEST ref", o1: "ZZ UX TEST note", c1: "on", i1: "on" },
      initials: "data:image/png;base64,ZZ",
    });
    expect(plan).toMatchObject({ requiredLeft: 0, optionalLeft: 0, initialsIds: ["i1"], boxCount: 2, finishesNow: true });
  });

  it("still counts a blank answer, an unticked box and initials with no picture", () => {
    const fields = [field("t1", "TEXT", true), field("c1", "CHECKBOX", true), field("i1", "INITIALS")];
    const plan = planAutoSign([{ fileName: "a.pdf", fields }], false, { fields: { t1: "  ", c1: "", i1: "on" }, initials: "" });
    expect(plan).toMatchObject({ requiredLeft: 3, initialsIds: [], finishesNow: false });
  });
});
