import { describe, expect, it } from "vitest";
import { parseDefinitionJson } from "./parse-definition-json";

describe("parseDefinitionJson", () => {
  it("parses JSON text", () => {
    expect(parseDefinitionJson("{\"code\":\"SG_X\"}")).toEqual({ code: "SG_X" });
  });
  it("turns broken JSON into a validation error", () => {
    expect(() => parseDefinitionJson("{")).toThrow("The draft could not be read");
  });
});
