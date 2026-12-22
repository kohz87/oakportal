import { describe, expect, it } from "vitest";
import { readRespondentSettings } from "@/lib/forms/settings/read-respondent-settings";

describe("readRespondentSettings", () => {
  it("gives no keys when the section is missing", () => {
    expect(readRespondentSettings({})).toEqual({ nameFieldKeys: [] });
  });

  it.each([
    ["a text", "name"],
    ["a number", 5],
    ["null", null],
    ["an object", { 0: "name" }],
  ])("gives no keys when the list is %s", (_label, nameFieldKeys) => {
    expect(readRespondentSettings({ respondent: { nameFieldKeys } })).toEqual({ nameFieldKeys: [] });
  });

  it("keeps the chosen keys in the order given, trimmed, without repeats or blanks", () => {
    const s = { respondent: { nameFieldKeys: [" surname ", "", "given_name", "surname", 7, "  "] } };
    expect(readRespondentSettings(s)).toEqual({ nameFieldKeys: ["surname", "given_name"] });
  });

  it("reads the choices a renaming has not finished replacing, also when there were none", () => {
    expect(readRespondentSettings({ respondent: { renamingFrom: [["a"], [], "x"] } })).toEqual({ nameFieldKeys: [], renamingFrom: [["a"]] });
    expect(readRespondentSettings({ respondent: { renamingFrom: [] } })).toEqual({ nameFieldKeys: [], renamingFrom: [] });
  });

  it("reads at most five keys", () => {
    const keys = ["k1", "k2", "k3", "k4", "k5", "k6", "k7"];
    expect(readRespondentSettings({ respondent: { nameFieldKeys: keys } }).nameFieldKeys).toEqual(["k1", "k2", "k3", "k4", "k5"]);
  });

  it("drops a key longer than 120 characters", () => {
    const long = "a".repeat(121);
    expect(readRespondentSettings({ respondent: { nameFieldKeys: [long, "ok"] } })).toEqual({ nameFieldKeys: ["ok"] });
  });
});
