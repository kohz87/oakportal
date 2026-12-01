import { describe, expect, it } from "vitest";
import { stripErrorPrefix } from "./strip-error-prefix";

describe("stripErrorPrefix", () => {
  it("names fields as the form does", () => {
    const failure = { ok: false as const, error: "2 fields need attention", fieldErrors: { "stage.name": ["Enter a name."], "patch.limitDays": ["Bad."], other: ["Kept."] } };
    expect(stripErrorPrefix(failure, ["stage.", "patch."]).fieldErrors).toEqual({ name: ["Enter a name."], limitDays: ["Bad."], other: ["Kept."] });
  });
});
