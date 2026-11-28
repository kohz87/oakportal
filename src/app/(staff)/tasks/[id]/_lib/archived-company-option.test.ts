import { describe, expect, it } from "vitest";
import { companyOptionsForTask } from "./archived-company-option";

const live = [{ value: "c1", label: "Kopi Lane Holdings" }];

describe("companyOptionsForTask", () => {
  it("shows the stored name of an archived company with (archived)", () => {
    expect(companyOptionsForTask(live, { id: "c9", name: "Harbourline Logistics" })).toEqual([...live, { value: "c9", label: "Harbourline Logistics (archived)" }]);
  });
  it("never leaves the label empty", () => {
    expect(companyOptionsForTask(live, { id: "c9", name: "" })[1]?.label).toBe("Company (archived)");
  });
  it("leaves a live company and a task with no company alone", () => {
    expect(companyOptionsForTask(live, { id: "c1", name: "Kopi Lane Holdings" })).toEqual(live);
    expect(companyOptionsForTask(live, null)).toEqual(live);
  });
});
