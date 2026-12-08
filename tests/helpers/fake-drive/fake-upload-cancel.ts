import type { FakeReply } from "../fake-graph/fake-graph-types";
import { graphErrorReply } from "../fake-graph/graph-error-reply";
import type { FakeDrive } from "./fake-drive-types";

// DELETE on an upload session address: the session and what it held are dropped (204), 404 when it is gone already.
export function fakeUploadCancel(drive: FakeDrive, sessionId: string): FakeReply {
  if (!drive.sessions.delete(sessionId)) return graphErrorReply(404, "itemNotFound");
  return { status: 204 };
}
