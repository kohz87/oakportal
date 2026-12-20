import { describe, expect, it } from "vitest";
import { listRuleUsers } from "./list-rule-users";

describe("listRuleUsers", () => {
  const fields = [
    { key: "zz_source", label: "ZZ UX TEST source", condition: null },
    { key: "zz_simple", label: "<p>ZZ UX TEST <b>simple</b></p>", condition: { fieldKey: "zz_source", equals: "yes" } },
    {
      key: "zz_nested",
      label: "ZZ UX TEST nested",
      condition: { logic: "and", rules: [{ logic: "or", rules: [{ fieldKey: "zz_source", operator: "equals", value: "no", simple: true }] }] },
    },
    { key: "zz_other", label: "ZZ UX TEST other", condition: { fieldKey: "zz_nested", equals: "yes" } },
  ];

  it("lists a question whose simple rule reads the key, with its label made plain", () => {
    expect(listRuleUsers(fields, "zz_source")).toEqual(["ZZ UX TEST simple", "ZZ UX TEST nested"]);
    expect(listRuleUsers([fields[1]], "zz_source")).toEqual(["ZZ UX TEST simple"]);
  });

  it("finds a key read deep inside a nested group", () => {
    expect(listRuleUsers(fields, "zz_nested")).toEqual(["ZZ UX TEST other"]);
  });

  it("returns an empty list when no rule reads the key", () => {
    expect(listRuleUsers(fields, "zz_missing")).toEqual([]);
  });

  it("skips the question itself", () => {
    const self = [{ key: "zz_self", label: "ZZ UX TEST self", condition: { fieldKey: "zz_self", equals: "yes" } }];
    expect(listRuleUsers(self, "zz_self")).toEqual([]);
  });

  it("uses a fallback label when the label is empty", () => {
    const blank = [{ key: "zz_blank", label: "  <p> </p>  ", condition: { fieldKey: "zz_source", equals: "yes" } }];
    expect(listRuleUsers(blank, "zz_source")).toEqual(["Untitled question"]);
  });
});
