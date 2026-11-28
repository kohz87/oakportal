import { describe, expect, it } from "vitest";
import { actionTone } from "./audit-action-tone";

describe("actionTone", () => {
  it("colours by kind of action, not all blue", () => {
    expect(actionTone("PROPOSAL_ACCEPTED")).toBe("violet");
    expect(actionTone("ENVELOPE_DECLINED")).toBe("red");
    expect(actionTone("COMPANY_DELETED")).toBe("red");
    expect(actionTone("COMPANY_CREATED")).toBe("green");
    expect(actionTone("ENVELOPE_SENT")).toBe("violet");
    expect(actionTone("COMPANY_UPDATED")).toBe("blue");
  });
});
