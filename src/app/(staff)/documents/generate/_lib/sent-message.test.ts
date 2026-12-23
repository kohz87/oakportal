import { describe, expect, it } from "vitest";
import { sentMessage } from "./sent-message";

const all = { notMailed: [], notRecorded: [], mailOff: false, changed: [] };

describe("sentMessage", () => {
  it("is empty when all went as it should", () => expect(sentMessage({ ...all, status: "sent" })).toBe(""));

  it("says who got no email, also when it had gone out before", () => {
    expect(sentMessage({ ...all, status: "already", notMailed: ["ZZ Tan"] })).toBe("It was sent before, so it was not sent again. The email to ZZ Tan did not go out. Send it again from the envelope.");
    expect(sentMessage({ ...all, status: "already", notMailed: ["ZZ Tan"], mailOff: true })).toContain("Email is not set up, so nobody got an email.");
  });

  it("says for whom no email is recorded", () => {
    expect(sentMessage({ ...all, status: "already", notRecorded: ["ZZ Tan", "ZZ Lim"] })).toBe("It was sent before, so it was not sent again. No email is recorded for ZZ Tan and ZZ Lim. Send it again from the envelope.");
  });

  it("names the documents that changed", () => {
    const one = { id: "a", title: "ZZ Letter", revision: 2 };
    expect(sentMessage({ ...all, status: "changed", changed: [one] })).toBe("ZZ Letter was changed after it was made here. Look at it before it goes out.");
    expect(sentMessage({ ...all, status: "changed", changed: [one, { ...one, title: "ZZ Minutes" }] })).toBe("ZZ Letter and ZZ Minutes were changed after they were made here. Look at them before they go out.");
  });
});
