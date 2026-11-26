import { describe, expect, it } from "vitest";
import { outcomeForActionType } from "./outcome-for-action-type";

describe("outcomeForActionType", () => {
  it("maps each non-manual stage type to its outcome", () => {
    expect(outcomeForActionType("COMPANY_PROFILE")).toBe("COMPANY");
    expect(outcomeForActionType("DOCUMENT_GENERATION")).toBe("GENERATED_DOCUMENT");
    expect(outcomeForActionType("ESIGNING")).toBe("ESIGNING_ENVELOPE");
  });

  it("gives a manual stage no outcome", () => {
    expect(outcomeForActionType("MANUAL")).toBeNull();
  });
});
