import { describe, expect, it } from "vitest";
import type { VaultHistoryView } from "@/server/vault/load-vault-history";
import { withUploadEvent } from "./with-upload-event";

const made = new Date("2026-11-20T02:00:00Z");
const line = (eventType: string): VaultHistoryView => ({ id: eventType, eventType, fromState: null, toState: null, reason: null, actorName: "Mei", createdAt: made });

describe("withUploadEvent", () => {
  it("adds the upload when the history is empty", () => {
    const out = withUploadEvent([], { createdAt: made, uploadedByName: "Mei", uploadedById: "u1" });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ eventType: "UPLOADED", actorName: "Mei", createdAt: made });
  });
  it("puts the upload last, after newer events, and names a client upload", () => {
    const out = withUploadEvent([line("UPDATED")], { createdAt: made, uploadedByName: null, uploadedById: null });
    expect(out.map((event) => event.eventType)).toEqual(["UPDATED", "UPLOADED"]);
    expect(out[1]?.actorName).toBe("Client");
  });
  it("calls a staff upload with no kept name Someone, not Client", () => {
    expect(withUploadEvent([], { createdAt: made, uploadedByName: null, uploadedById: "u1" })[0]?.actorName).toBe("Someone");
  });
  it("leaves a history that already has its upload line", () => {
    const history = [line("UPLOADED")];
    expect(withUploadEvent(history, { createdAt: made, uploadedByName: "Mei", uploadedById: "u1" })).toBe(history);
  });
});
