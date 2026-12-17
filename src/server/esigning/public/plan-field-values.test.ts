import { describe, expect, it } from "vitest";
import { planFieldValues } from "./plan-field-values";

const none = { signature: false, initials: false };

describe("planFieldValues", () => {
  it("fills the date and signature and takes text answers", () => {
    const plan = planFieldValues(
      [
        { id: "s", type: "SIGNATURE", required: true, label: null },
        { id: "d", type: "DATE_SIGNED", required: true, label: null },
        { id: "n", type: "NAME", required: true, label: "Name" },
      ],
      { s: "on", n: "  Mei Ling Tan " },
      "25 Nov 2026",
      { signature: true, initials: false },
    );
    expect(plan.ok).toBe(true);
    if (plan.ok) {
      expect(plan.writes).toContainEqual({ fieldId: "s", value: null, image: "signature" });
      expect(plan.writes).toContainEqual({ fieldId: "d", value: "25 Nov 2026", image: null });
      expect(plan.writes).toContainEqual({ fieldId: "n", value: "Mei Ling Tan", image: null });
    }
  });
  it("reports a missing required answer and a missing signature", () => {
    const plan = planFieldValues(
      [{ id: "s", type: "SIGNATURE", required: true, label: null }, { id: "n", type: "NAME", required: true, label: "Name" }],
      {},
      "25 Nov 2026",
      { signature: false, initials: false },
    );
    expect(plan.ok).toBe(false);
    if (!plan.ok) {
      expect(plan.fieldErrors.s).toEqual(["Draw or type your signature."]);
      expect(plan.fieldErrors.n).toEqual(["Name is required."]);
    }
  });
  it("refuses an unticked required box by name, and lets an optional one through", () => {
    const fields = [
      { id: "a", type: "CHECKBOX", required: true, label: "I agree" },
      { id: "o", type: "CHECKBOX", required: false, label: "Newsletter" },
    ];
    const refused = planFieldValues(fields, {}, "25 Nov 2026", none);
    expect(refused).toEqual({ ok: false, fieldErrors: { a: ["Tick I agree to sign."] }, problems: [{ fieldId: "a", why: "tick" }] });
    const signed = planFieldValues(fields, { a: "on" }, "25 Nov 2026", none);
    expect(signed.ok && signed.writes.map((w) => w.value)).toEqual(["on", ""]);
  });
  it("takes 500 characters and calls 501 too long, not missing", () => {
    const fields = [{ id: "t", type: "TEXT", required: true, label: "Job title" }];
    expect(planFieldValues(fields, { t: "a".repeat(500) }, "25 Nov 2026", none).ok).toBe(true);
    const over = planFieldValues(fields, { t: "a".repeat(501) }, "25 Nov 2026", none);
    expect(!over.ok && over.problems).toEqual([{ fieldId: "t", why: "long" }]);
  });
  it("never takes the signature for the initials, nor the initials for the signature", () => {
    const fields = [
      { id: "s", type: "SIGNATURE", required: true, label: null },
      { id: "i", type: "INITIALS", required: true, label: null },
    ];
    const applied = { s: "on", i: "on" };
    const signatureOnly = planFieldValues(fields, applied, "25 Nov 2026", { signature: true, initials: false });
    expect(!signatureOnly.ok && signatureOnly.problems).toEqual([{ fieldId: "i", why: "initials" }]);
    const initialsOnly = planFieldValues(fields, applied, "25 Nov 2026", { signature: false, initials: true });
    expect(!initialsOnly.ok && initialsOnly.problems).toEqual([{ fieldId: "s", why: "signature" }]);
    const both = planFieldValues(fields, applied, "25 Nov 2026", { signature: true, initials: true });
    expect(both.ok && both.writes.map((w) => w.image)).toEqual(["signature", "initials"]);
  });

  it("refuses every signature and initials box the picture was not applied to", () => {
    const fields = [
      { id: "s1", type: "SIGNATURE", required: true, label: null },
      { id: "s2", type: "SIGNATURE", required: false, label: null },
      { id: "s3", type: "SIGNATURE", required: true, label: null },
      { id: "i1", type: "INITIALS", required: true, label: null },
    ];
    const plan = planFieldValues(fields, { s1: "on", s2: "" }, "25 Nov 2026", { signature: true, initials: true });
    expect(!plan.ok && plan.problems).toEqual([
      { fieldId: "s2", why: "signature" },
      { fieldId: "s3", why: "signature" },
      { fieldId: "i1", why: "initials" },
    ]);
    expect(!plan.ok && plan.fieldErrors.s2).toEqual(["Sign every signature box."]);
    expect(!plan.ok && plan.fieldErrors.i1).toEqual(["Fill every initials box."]);
  });
});
