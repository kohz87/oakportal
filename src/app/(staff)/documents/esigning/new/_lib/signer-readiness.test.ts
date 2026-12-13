import { describe, expect, it } from "vitest";
import type { SendProblem } from "../actions/send-problem";
import { signerReadiness } from "./signer-readiness";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });
const problem = (code: string, recipientId = "a", message = code): SendProblem => ({ code, message, recipientId });

describe("signerReadiness", () => {
  it("is empty when the signer has a signature and no problems", () => {
    expect(signerReadiness("a", [f("1")], [])).toEqual([]);
  });

  it("asks for a signature field when there is none", () => {
    expect(signerReadiness("a", [], [])).toEqual(["Needs a signature field"]);
  });

  it("gives one email line for both email problems", () => {
    const problems = [problem("EMAIL_REQUIRED"), problem("ACCESS_CODE_EMAIL_REQUIRED")];
    expect(signerReadiness("a", [f("1")], problems)).toEqual(["Needs an email address"]);
  });

  it("passes on the message of another problem for the signer", () => {
    const problems = [problem("GROUP_MISSING", "a", "Choose a group for this signer.")];
    expect(signerReadiness("a", [f("1")], problems)).toEqual(["Choose a group for this signer."]);
  });

  it("ignores another signer's problems and the signature problem", () => {
    const problems = [problem("EMAIL_REQUIRED", "b"), problem("SIGNATURE_MISSING", "a")];
    expect(signerReadiness("a", [f("1")], problems)).toEqual([]);
  });
});
