import type { FakeReply } from "./fake-graph-types";

// Graph's error answer: status and error code (for example 403 and "ErrorAccessDenied").
export function graphErrorReply(status: number, code: string): FakeReply {
  return { status, json: { error: { code, message: "Made-up message from the fake Graph." } } };
}
