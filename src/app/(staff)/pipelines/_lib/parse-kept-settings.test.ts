import { describe, expect, it } from "vitest";
import { keptSettingsOf } from "./kept-settings-of";
import { parseKeptSettings } from "./parse-kept-settings";

describe("parseKeptSettings", () => {
  it("keeps other settings and drops the checklist and branches", () => {
    expect(parseKeptSettings('{"expiresInDays":14,"branches":[],"checklistItems":[]}')).toEqual({ expiresInDays: 14 });
  });

  it("returns an empty object for missing or broken input", () => {
    expect(parseKeptSettings(undefined)).toEqual({});
    expect(parseKeptSettings("[1]")).toEqual({});
    expect(parseKeptSettings("{broken")).toEqual({});
  });
});

describe("keptSettingsOf", () => {
  it("leaves out the checklist and branches", () => {
    expect(keptSettingsOf({ signingOrder: "PARALLEL", branches: [], checklistItems: [] })).toEqual({
      signingOrder: "PARALLEL",
    });
  });
});
