import { describe, expect, it } from "vitest";
import { publicRequestState } from "./public-request-state";

describe("publicRequestState", () => {
  it("is cancelled when the request was cancelled, even if it was never sent", () => {
    expect(publicRequestState({ status: "REQUEST_CANCELLED", sent: false, allReceived: false })).toBe("cancelled");
  });

  it("is inactive when the request was never sent", () => {
    expect(publicRequestState({ status: "REQUEST_PENDING", sent: false, allReceived: false })).toBe("inactive");
  });

  it("is done when every item is received or the request is resolved", () => {
    expect(publicRequestState({ status: "REQUEST_WAITING_CLIENT", sent: true, allReceived: true })).toBe("done");
    expect(publicRequestState({ status: "REQUEST_RESOLVED", sent: true, allReceived: false })).toBe("done");
  });

  it("is expired when open and past its expiry, but a finished request stays done", () => {
    expect(publicRequestState({ status: "REQUEST_WAITING_CLIENT", sent: true, allReceived: false, expired: true })).toBe("expired");
    expect(publicRequestState({ status: "REQUEST_RESOLVED", sent: true, allReceived: true, expired: true })).toBe("done");
  });

  it("is open otherwise", () => {
    expect(publicRequestState({ status: "REQUEST_WAITING_CLIENT", sent: true, allReceived: false })).toBe("open");
  });
});
