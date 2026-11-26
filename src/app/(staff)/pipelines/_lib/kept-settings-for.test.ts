import { describe, expect, it } from "vitest";
import { keptSettingsFor } from "./kept-settings-for";

describe("keptSettingsFor", () => {
  const raw = '{"signingOrder":"SEQUENTIAL"}';

  it("keeps the settings while the type stays the same", () => {
    expect(keptSettingsFor("ESIGNING", "ESIGNING", raw)).toEqual({ signingOrder: "SEQUENTIAL" });
  });

  it("resets the settings when the type changes", () => {
    expect(keptSettingsFor("ESIGNING", "MANUAL", raw)).toEqual({});
  });

  it("has no settings to keep for a new stage", () => {
    expect(keptSettingsFor(undefined, "ESIGNING", raw)).toEqual({});
  });
});
