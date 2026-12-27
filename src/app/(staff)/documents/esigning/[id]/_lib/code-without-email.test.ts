import { describe, expect, it } from "vitest";
import { codeWithoutEmail } from "./code-without-email";

const signer = (id: string, status: "NOTIFIED" | "QUEUED" | "SIGNED", requiresAccessCode = true, type: "SIGNER" | "CC" = "SIGNER") => ({ id, name: "ZZ " + id, type, status, requiresAccessCode });

describe("codeWithoutEmail", () => {
  it("names who can't get the code, and what can be done", () => {
    expect(codeWithoutEmail([signer("Mei", "NOTIFIED"), signer("Ravi", "QUEUED"), signer("Ann", "NOTIFIED", false)], null)).toBe(
      "ZZ Mei and ZZ Ravi can’t open this envelope: it asks for a one-time code by email, and email is not set up here. Void it, press “Copy as new draft”, and choose “Signing link only” in the draft. Or have email set up: the links then work as they are.",
    );
  });

  it("says that a signature is given again, and nothing where nobody waits for a code", () => {
    expect(codeWithoutEmail([signer("Mei", "NOTIFIED"), signer("Ravi", "SIGNED")], null)).toContain("Whoever has signed signs again.");
    expect(codeWithoutEmail([signer("Ravi", "SIGNED"), signer("Ann", "NOTIFIED", false), signer("Cc", "QUEUED", true, "CC")], null)).toBeNull();
    // Who is signed in here signs from this page, without a code.
    expect(codeWithoutEmail([signer("Mei", "NOTIFIED")], "Mei")).toBeNull();
  });
});
