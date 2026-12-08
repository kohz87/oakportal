import type { FakeReply } from "../fake-graph/fake-graph-types";
import { graphErrorReply } from "../fake-graph/graph-error-reply";
import type { FakeDrive } from "./fake-drive-types";

// GET on an upload session address: the byte the session expects next, or 404 when the session is gone.
export function fakeUploadStatus(drive: FakeDrive, sessionId: string): FakeReply {
  const session = drive.sessions.get(sessionId);
  if (!session) return graphErrorReply(404, "itemNotFound");
  return { json: { expirationDateTime: "2030-01-01T00:00:00Z", nextExpectedRanges: [session.receivedBytes + "-"] } };
}
