import { describe, expect, it } from "vitest";
import { responsibilityLabel } from "./responsibility-label";

describe("responsibilityLabel", () => {
  it("reads a deadline with no filer set as filed by our firm", () => {
    expect(responsibilityLabel(null)).toBe("Our firm");
    expect(responsibilityLabel(undefined)).toBe("Our firm");
    expect(responsibilityLabel("")).toBe("Our firm");
  });

  it("keeps the label of a filer that is set", () => {
    expect(responsibilityLabel("OAKCLOUD")).toBe("Our firm");
    expect(responsibilityLabel("CLIENT")).toBe("Client");
    expect(responsibilityLabel("EXTERNAL_PROVIDER")).toBe("External provider");
    expect(responsibilityLabel("UNCONFIRMED")).toBe("To be confirmed");
  });
});
