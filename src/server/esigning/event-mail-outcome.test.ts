import { describe, expect, it } from "vitest";
import { eventMailOutcome } from "./event-mail-outcome";

describe("eventMailOutcome", () => {
  it("is empty for metadata that is not an object", () => {
    expect(eventMailOutcome(null)).toEqual({ mail: null, maybeSent: false });
    expect(eventMailOutcome("x")).toEqual({ mail: null, maybeSent: false });
    expect(eventMailOutcome([])).toEqual({ mail: null, maybeSent: false });
  });

  it("marks a mail that was in fact the invitation", () => {
    for (const sentAs of ["invitation", "your-turn"]) expect(eventMailOutcome({ sentAs }).invitation).toBe(true);
    expect(eventMailOutcome({ sentAs: "other" }).invitation).toBeUndefined();
  });

  it("reads a known mail kind", () => {
    expect(eventMailOutcome({ mail: "resend" })).toEqual({ mail: "resend", maybeSent: false });
  });

  it("ignores an unknown mail kind and a maybeSent that is not true", () => {
    expect(eventMailOutcome({ mail: "other", maybeSent: "yes" })).toEqual({ mail: null, maybeSent: false });
  });

  it("reads a completion mail, with the outbox flag and the address when recorded", () => {
    expect(eventMailOutcome({ mail: "completion" })).toEqual({ mail: "completion", maybeSent: false });
    expect(eventMailOutcome({ mail: "completion", outbox: true, to: "copy@kopi.example" })).toEqual({
      mail: "completion", maybeSent: false, outbox: true, to: "copy@kopi.example",
    });
  });

  it("reads a mail that may have been sent", () => {
    expect(eventMailOutcome({ mail: "invite", maybeSent: true })).toEqual({ mail: "invite", maybeSent: true });
  });

  it("marks mail that never left this computer", () => {
    expect(eventMailOutcome({ mail: "invite", mailOff: true })).toEqual({ mail: "invite", maybeSent: false, notEmailed: true });
    expect(eventMailOutcome({ emailed: false, mailOff: true })).toEqual({ mail: null, maybeSent: false, notEmailed: true });
    expect(eventMailOutcome({ emailed: false })).toEqual({ mail: null, maybeSent: false });
    expect(eventMailOutcome({ emailed: true })).toEqual({ mail: null, maybeSent: false });
  });
});
