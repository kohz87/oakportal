import { describe, expect, it } from "vitest";
import type { SendProblem } from "@/server/esigning/find-send-problems";
import { currentProblems } from "./current-problems";
import type { WizardDelivery, WizardSigner } from "./wizard-types";

const delivery = (overrides: Partial<WizardDelivery>): WizardDelivery => ({
  method: "link",
  subject: "",
  message: "",
  access: "link",
  expiryDays: 0,
  remindersOn: false,
  everyDays: 2,
  maxReminders: 3,
  remindBeforeDays: null,
  notifySignersOnCompletion: true,
  copyCcOnCompletion: true,
  saveToSharePoint: false,
  ...overrides,
});

const signer = (email: string): WizardSigner => ({
  id: "r1",
  name: "Mei Ling",
  role: "Director",
  email,
  address: "",
  contactId: null,
  officerId: null,
  group: "A",
});

describe("currentProblems", () => {
  it("drops a server email code that no longer applies and keeps the other problems in order", () => {
    const server: SendProblem[] = [
      { code: "ACCESS_CODE_EMAIL_REQUIRED", message: "x", recipientId: "r1" },
      { code: "NO_DOCUMENTS", message: "Add at least one document." },
      { code: "SIGNING_ORDER_MISSING", message: "y", recipientId: "r1" },
    ];
    const result = currentProblems(server, { signers: [signer("")], delivery: delivery({ method: "link", access: "link" }) });
    expect(result.map((problem) => problem.code)).toEqual(["NO_DOCUMENTS", "SIGNING_ORDER_MISSING"]);
  });

  it("adds the access code problem once when codes are required and a signer has no email", () => {
    const result = currentProblems([], { signers: [signer("")], delivery: delivery({ method: "link", access: "code" }) });
    expect(result).toEqual([expect.objectContaining({ code: "ACCESS_CODE_EMAIL_REQUIRED", recipientId: "r1" })]);
  });

  it("asks for no address where email is not set up, and for the plain link instead of a code", () => {
    const now = (patch: Partial<WizardDelivery>) => currentProblems([], { signers: [signer("")], delivery: delivery(patch) }, true).map((problem) => problem.code);
    expect(now({ method: "email" })).toEqual([]);
    for (const method of ["email", "link"] as const) expect(now({ method, access: "code" })).toEqual(["CODE_WITHOUT_EMAIL"]);
  });

  it("asks only for EMAIL_REQUIRED with email delivery, and nothing once switched back to links", () => {
    const emailing = currentProblems([], { signers: [signer("")], delivery: delivery({ method: "email", access: "code" }) });
    expect(emailing.map((problem) => problem.code)).toEqual(["EMAIL_REQUIRED"]);
    const sharing = currentProblems(emailing, { signers: [signer("")], delivery: delivery({ method: "link", access: "link" }) });
    expect(sharing).toEqual([]);
  });
});
