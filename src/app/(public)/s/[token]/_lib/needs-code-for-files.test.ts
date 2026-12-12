import { describe, expect, it } from "vitest";
import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";
import { needsCodeForFiles } from "./needs-code-for-files";

type View = Pick<SigningSessionView, "state" | "recipient">;
const signedWithCode: View = { state: "signed", recipient: { requiresAccessCode: true, status: "SIGNED" } as View["recipient"] };

describe("needsCodeForFiles", () => {
  it("asks for the code for a code-protected signer who signed, without the code, on a signed or completed page", () => {
    expect(needsCodeForFiles(signedWithCode, false)).toBe(true);
    expect(needsCodeForFiles({ ...signedWithCode, state: "completed" }, false)).toBe(true);
  });

  it("does not ask once the code is verified", () => {
    expect(needsCodeForFiles(signedWithCode, true)).toBe(false);
  });

  it("does not ask a signer who has no code", () => {
    expect(needsCodeForFiles({ ...signedWithCode, recipient: { requiresAccessCode: false, status: "SIGNED" } as View["recipient"] }, false)).toBe(false);
  });

  it("does not ask before the signer has signed, or on other pages", () => {
    expect(needsCodeForFiles({ ...signedWithCode, recipient: { requiresAccessCode: true, status: "SENT" } as View["recipient"] }, false)).toBe(false);
    expect(needsCodeForFiles({ ...signedWithCode, state: "sign" }, false)).toBe(false);
  });
});
