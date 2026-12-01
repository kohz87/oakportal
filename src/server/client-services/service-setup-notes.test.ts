import { describe, expect, it } from "vitest";
import { serviceSetupNotes, type ServiceSetupFlags } from "./service-setup-notes";

const clear: ServiceSetupFlags = { noRulesOnType: false, ruleNotPublished: false, allRulesOff: false, rulesNeedInput: false, noYearEnd: false, noPlannableRules: false, heldBack: 0 };

describe("service setup notes", () => {
  it("has nothing to say when all is well", () => {
    expect(serviceSetupNotes(clear)).toEqual([]);
  });

  it("explains in plain words why a service may get no deadlines", () => {
    expect(serviceSetupNotes({ ...clear, noRulesOnType: true, noPlannableRules: true })).toEqual(["This kind of service has no deadline rules yet. Add them in Setup, Deadline rules, then try again."]);
    expect(serviceSetupNotes({ ...clear, noYearEnd: true })).toEqual(["The client has no financial year end, so year-based deadlines cannot be planned."]);
    expect(serviceSetupNotes({ ...clear, allRulesOff: true, noPlannableRules: true })).toEqual(["All of this service's deadline rules are switched off."]);
  });

  it("counts close matches that were held back", () => {
    expect(serviceSetupNotes({ ...clear, heldBack: 1 })[0]).toContain("1 deadline was held back");
    expect(serviceSetupNotes({ ...clear, heldBack: 3 })[0]).toContain("3 deadlines were held back");
  });
});
