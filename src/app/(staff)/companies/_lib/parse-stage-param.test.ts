import { describe, expect, it } from "vitest";
import { parseStageParam } from "./parse-stage-param";

describe("parseStageParam", () => {
  it("maps lower-case URL values to stages", () => {
    expect(parseStageParam("onboarding")).toBe("ONBOARDING");
    expect(parseStageParam(" Active ")).toBe("ACTIVE");
  });
  it("ignores unknown, blank or missing values", () => {
    expect(parseStageParam("archived")).toBeUndefined();
    expect(parseStageParam("")).toBeUndefined();
    expect(parseStageParam(undefined)).toBeUndefined();
  });
});
