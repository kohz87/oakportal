import { describe, expect, it } from "vitest";
import { assertSignInAddress } from "./assert-sign-in-address";

describe("assertSignInAddress", () => {
  it("accepts an https address and localhost, refuses plain http elsewhere and no address", () => {
    expect(() => assertSignInAddress({ APP_URL: "https://staff.firm.example" })).not.toThrow();
    expect(() => assertSignInAddress({ APP_URL: "http://localhost:3100" })).not.toThrow();
    expect(() => assertSignInAddress({ APP_URL: "http://10.1.1.199:3100" })).toThrow(/https/);
    expect(() => assertSignInAddress({})).toThrow(/https/);
  });

  it("words the refusal in plain language, with no setting name", () => {
    let text = "";
    try {
      assertSignInAddress({});
    } catch (err) {
      text = JSON.stringify((err as { fieldErrors?: unknown }).fieldErrors) + " " + (err as Error).message;
    }
    expect(text).toContain("https");
    expect(text).not.toMatch(/[A-Z]{2,}_[A-Z]/);
  });
});
