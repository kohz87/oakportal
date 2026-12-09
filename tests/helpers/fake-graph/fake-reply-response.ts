import type { FakeReply } from "./fake-graph-types";

// The Response a scripted reply stands for.
export function fakeReplyResponse(reply: FakeReply): Response {
  const status = reply.status ?? 200;
  const headers = new Headers(reply.headers);
  const bodiless = status === 202 || status === 204 || status === 304;
  if (reply.json !== undefined && !bodiless) {
    headers.set("Content-Type", "application/json");
    return new Response(JSON.stringify(reply.json), { status, headers });
  }
  return new Response(bodiless ? null : (reply.text ?? ""), { status, headers });
}
