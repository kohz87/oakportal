import { UPLOAD_FRAGMENT_UNIT_BYTES } from "../../../src/lib/graph/graph-constants";
import type { FakeReply, RecordedRequest } from "../fake-graph/fake-graph-types";
import { graphErrorReply } from "../fake-graph/graph-error-reply";
import { FAKE_APP_ID } from "./fake-app-id";
import type { FakeDrive } from "./fake-drive-types";
import { fakeItemJson } from "./fake-item-json";

// PUT of one fragment to an upload session address, as Graph documents it (https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession):
// fragments come in order (a fragment already received or out of order is 416), every one but the last is a multiple of 320 KiB (else 400), 202 until the
// last byte, then 201 with the item. A name taken meanwhile is 409 at the LAST fragment only (the session stays until it is deleted). A session that
// is gone (finished, deleted) is 404. A name in loseReplyFor is stored and answered 504 once (a lost answer).
export function fakeUploadFragment(drive: FakeDrive, sessionId: string, request: RecordedRequest): FakeReply {
  const session = drive.sessions.get(sessionId);
  if (!session) return graphErrorReply(404, "itemNotFound");
  const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(request.headers["content-range"] ?? "");
  if (!range) return graphErrorReply(400, "invalidRange");
  const [start, end, total] = [Number(range[1]), Number(range[2]), Number(range[3])];
  const size = request.bytes?.byteLength ?? 0;
  if (size !== end - start + 1 || end >= total || (session.total !== 0 && session.total !== total)) return graphErrorReply(400, "invalidRange");
  if (start !== session.receivedBytes) return graphErrorReply(416, "invalidRange");
  const isLast = end + 1 === total;
  if (!isLast && size % UPLOAD_FRAGMENT_UNIT_BYTES !== 0) return graphErrorReply(400, "fragmentSizeNotMultipleOf320KiB");
  session.total = total;
  session.received.push(request.bytes ?? new Uint8Array());
  session.receivedBytes += size;
  if (!isLast) return { status: 202, json: { expirationDateTime: "2030-01-01T00:00:00Z", nextExpectedRanges: [session.receivedBytes + "-"] } };
  if (drive.find(session.parentId, session.name)) return graphErrorReply(409, "nameAlreadyExists");
  const bytes = new Uint8Array(session.total);
  let at = 0;
  for (const part of session.received) {
    bytes.set(part, at);
    at += part.byteLength;
  }
  const item = drive.addFile(session.parentId, session.name, bytes, FAKE_APP_ID);
  drive.sessions.delete(sessionId);
  if (drive.loseReplyFor.delete(session.name)) return { status: 504 };
  return { status: 201, json: fakeItemJson(drive, item) };
}
