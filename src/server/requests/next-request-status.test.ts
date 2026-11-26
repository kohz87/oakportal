import { describe, expect, it } from "vitest";
import { nextRequestStatus } from "./next-request-status";

describe("nextRequestStatus", () => {
  it("resolves when every item is received", () => {
    expect(nextRequestStatus("REQUEST_WAITING_CLIENT", ["RECEIVED", "RECEIVED"])).toBe("REQUEST_RESOLVED");
  });

  it("moves an open request to in progress when some items are received", () => {
    expect(nextRequestStatus("REQUEST_WAITING_CLIENT", ["RECEIVED", "WAITING"])).toBe("REQUEST_IN_PROGRESS");
    expect(nextRequestStatus("REQUEST_PENDING", ["RECEIVED", "WAITING"])).toBe("REQUEST_IN_PROGRESS");
  });

  it("keeps a cancelled request cancelled and an untouched request as it is", () => {
    expect(nextRequestStatus("REQUEST_CANCELLED", ["RECEIVED"])).toBe("REQUEST_CANCELLED");
    expect(nextRequestStatus("REQUEST_WAITING_CLIENT", ["WAITING", "WAITING"])).toBe("REQUEST_WAITING_CLIENT");
  });
});
