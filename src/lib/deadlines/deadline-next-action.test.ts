import { describe, expect, it } from "vitest";
import { deadlineNextAction, type DeadlineNextActionInput } from "./deadline-next-action";

const CASES: { name: string; input: DeadlineNextActionInput; kind: string; label: string }[] = [
  { name: "a provisional financial period", input: { periodProvisional: true }, kind: "check_period", label: "Check the financial period" },
  { name: "an unknown filing status", input: { filingStatusUnconfirmed: true }, kind: "record_status", label: "Record or waive" },
  { name: "the client files", input: { filingResponsibility: "CLIENT" }, kind: "monitor_external", label: "Confirm filed" },
  { name: "an outside firm files", input: { filingResponsibility: "EXTERNAL_PROVIDER" }, kind: "monitor_external", label: "Confirm filed" },
  { name: "our firm files", input: { filingResponsibility: "OAKCLOUD" }, kind: "file", label: "Record filing" },
  { name: "an unconfirmed responsibility", input: { filingResponsibility: "UNCONFIRMED" }, kind: "file", label: "Record filing" },
  { name: "a null responsibility", input: { filingResponsibility: null }, kind: "file", label: "Record filing" },
  { name: "no fields at all", input: {}, kind: "file", label: "Record filing" },
];

describe("deadlineNextAction", () => {
  it.each(CASES)("gives $name the $kind action", ({ input, kind, label }) => {
    const action = deadlineNextAction(input);
    expect(action.kind).toBe(kind);
    expect(action.label).toBe(label);
  });

  it("gives a check of the period first when both flags are set", () => {
    expect(deadlineNextAction({ periodProvisional: true, filingStatusUnconfirmed: true }).kind).toBe("check_period");
  });

  it("gives the status record when the status is unknown and the client files", () => {
    expect(deadlineNextAction({ filingStatusUnconfirmed: true, filingResponsibility: "CLIENT" }).kind).toBe("record_status");
  });

  it("counts a flag only when it is true", () => {
    expect(deadlineNextAction({ periodProvisional: null, filingStatusUnconfirmed: false }).kind).toBe("file");
  });

  it.each(["CLIENT", "EXTERNAL_PROVIDER"])("asks to confirm a filing by %s, and counts it that way", (filingResponsibility) => {
    const action = deadlineNextAction({ filingResponsibility });
    expect(action.hint).toContain("confirm");
    expect(action.tally).toBe("to confirm filed");
  });

  it("never says 'file it' for a deadline that is not ours to file", () => {
    const inputs: DeadlineNextActionInput[] = [
      { periodProvisional: true },
      { filingStatusUnconfirmed: true },
      { filingResponsibility: "CLIENT" },
      { filingResponsibility: "EXTERNAL_PROVIDER" },
    ];
    for (const input of inputs) {
      expect(deadlineNextAction(input).hint).not.toMatch(/\bfile it\b/i);
    }
  });
});
