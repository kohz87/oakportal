import { describe, expect, it } from "vitest";
import { ConflictError } from "@/lib/errors";
import { GraphError } from "@/lib/graph/graph-error";
import { plainSyncError } from "./plain-sync-error";

describe("plainSyncError", () => {
  it("turns a Graph refusal into plain words with the status only", () => {
    const err = plainSyncError(new GraphError(403, undefined, "ErrorAccessDenied"));
    expect(err).toBeInstanceOf(ConflictError);
    expect((err as Error).message).toBe("Calendar sync refused (403): the app has no access to this mailbox's calendar.");
  });

  it("says a Graph outage is Microsoft's problem", () => {
    expect((plainSyncError(new GraphError(500)) as Error).message).toBe("Calendar sync failed (500): Microsoft Graph had a problem. Try again.");
  });

  it("gives a 400 its own wording, and throttling says the next run carries on", () => {
    expect((plainSyncError(new GraphError(400)) as Error).message).toMatch(/^Calendar sync refused \(400\): Microsoft Graph did not accept the request\./);
    expect((plainSyncError(new GraphError(429)) as Error).message).toMatch(/next run carries on/);
  });

  it("explains a list that came back without the tag", () => {
    expect((plainSyncError(new GraphError(502, undefined, "TagNotReturned")) as Error).message).toMatch(/Nothing was changed/);
  });

  it("leaves any other error alone", () => {
    const other = new Error("database down");
    expect(plainSyncError(other)).toBe(other);
  });
});
