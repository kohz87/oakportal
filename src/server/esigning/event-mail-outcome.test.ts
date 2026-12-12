import { describe, expect, it } from "vitest";
import { eventMailOutcome } from "./event-mail-outcome";

describe("eventMailOutcome", () => {
  it("is empty for metadata that is not an object", () => {
    expect(eventMailOutcome(null)).toEqual({ mail: null, maybeSent: false });
    expect(eventMailOutcome("x")).toEqual({ mail: null, maybeSent: false });
    expect(eventMailOutcome([])).toEqual({ mail: null, maybeSent: false });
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
});
