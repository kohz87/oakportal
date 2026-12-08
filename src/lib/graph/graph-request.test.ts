import { afterEach, describe, expect, it, vi } from "vitest";
import { graphErrorReply } from "../../../tests/helpers/fake-graph/graph-error-reply";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../../../tests/helpers/fake-graph/install-fake-graph";
import { throttledReply } from "../../../tests/helpers/fake-graph/throttled-reply";
import { GraphError } from "./graph-error";
import { graphJson } from "./graph-json";
import { graphRequest } from "./graph-request";

const TOKEN = "fake-token-made-up-777";

afterEach(() => expectAllScripted());

function timing() {
  const waits: number[] = [];
  return { waits, sleep: async (ms: number) => void waits.push(ms), now: () => 0 };
}

describe("graphRequest", () => {
  it("sends the bearer token, accepts JSON and posts a JSON body", async () => {
    const fake = installFakeGraph().on("POST", "/users/:id/sendMail", { status: 202 });
    await graphRequest(TOKEN, "/users/office@firm.example/sendMail", { method: "POST", body: { subject: "ZZ Test Pte. Ltd." } });
    const [call] = fake.requests;
    expect(call?.url).toBe("https://graph.microsoft.com/v1.0/users/office@firm.example/sendMail");
    expect(call?.headers.authorization).toBe("Bearer " + TOKEN);
    expect(call?.headers["content-type"]).toBe("application/json");
    expect(call?.body).toEqual({ subject: "ZZ Test Pte. Ltd." });
  });

  it("does not let a caller header replace Authorization", async () => {
    const fake = installFakeGraph().on("GET", "/me", { json: {} });
    await graphRequest(TOKEN, "/me", { headers: { Authorization: "Bearer other", Prefer: "odata.maxpagesize=5" } });
    expect(fake.requests[0]?.headers.authorization).toBe("Bearer " + TOKEN);
    expect(fake.requests[0]?.headers.prefer).toBe("odata.maxpagesize=5");
  });

  it("returns JSON, and undefined for an answer with no body", async () => {
    installFakeGraph().on("GET", "/a", { json: { id: "1" } }).on("POST", "/b", { status: 202 });
    expect(await graphJson(TOKEN, "/a")).toEqual({ id: "1" });
    expect(await graphJson(TOKEN, "/b", { method: "POST", body: {} })).toBeUndefined();
  });

  it("refuses any address outside https://graph.microsoft.com/v1.0/ before a request is made", async () => {
    const fake = installFakeGraph().on("GET", "*", { json: {} });
    const refused = [
      "https://evil.example/v1.0/me",
      "http://graph.microsoft.com/v1.0/me",
      "https://graph.microsoft.com.evil.example/v1.0/me",
      "https://graph.microsoft.com@evil.example/v1.0/me",
      "https://graph.microsoft.com/beta/me",
      "https://graph.microsoft.com/v1.0/../beta/me",
      "https://graph.microsoft.com:8443/v1.0/me",
      "https://graph.microsoft.com/v1.0",
      "not a url",
    ];
    for (const url of refused) {
      await expect(graphRequest(TOKEN, url)).rejects.toBeInstanceOf(GraphError);
    }
    expect(fake.requests).toHaveLength(0);
  });

  it("retries a 429, waits for Retry-After and then succeeds", async () => {
    const fake = installFakeGraph().on("GET", "/me", [throttledReply(2), { json: { id: "ok" } }]);
    const t = timing();
    expect(await graphJson(TOKEN, "/me", t)).toEqual({ id: "ok" });
    expect(fake.requests).toHaveLength(2);
    expect(t.waits).toEqual([2000]);
  });

  it("waits up to the 30 second cap, and tries at most three times", async () => {
    const fake = installFakeGraph().on("GET", "/me", throttledReply(30));
    const t = timing();
    const err = await graphRequest(TOKEN, "/me", t).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GraphError);
    expect((err as GraphError).status).toBe(429);
    expect(fake.requests).toHaveLength(3);
    expect(t.waits).toEqual([30_000, 30_000]);
  });

  it("returns the 429 at once when Retry-After is longer than the cap", async () => {
    const fake = installFakeGraph().on("GET", "/me", throttledReply(3600));
    const t = timing();
    await expect(graphRequest(TOKEN, "/me", t)).rejects.toMatchObject({ status: 429 });
    expect(fake.requests).toHaveLength(1);
    expect(t.waits).toEqual([]);
  });

  it("retries a 504 on GET, PUT and DELETE", async () => {
    for (const method of ["GET", "PUT", "DELETE"] as const) {
      const fake = installFakeGraph().on(method, "/x", [throttledReply(null, 504), { json: {} }]);
      await graphRequest(TOKEN, "/x", { ...timing(), method });
      expect(fake.requests).toHaveLength(2);
    }
  });

  it("does not retry a 504 on POST or PATCH by default (the work may be done), but still retries 429 and 503", async () => {
    for (const method of ["POST", "PATCH"] as const) {
      const fake = installFakeGraph().on(method, "/x", throttledReply(null, 504));
      await expect(graphRequest(TOKEN, "/x", { ...timing(), method, body: {} })).rejects.toMatchObject({ status: 504 });
      expect(fake.requests).toHaveLength(1);
      for (const status of [429, 503]) {
        const again = installFakeGraph().on(method, "/x", [throttledReply(null, status), { json: {} }]);
        await graphRequest(TOKEN, "/x", { ...timing(), method, body: {} });
        expect(again.requests).toHaveLength(2);
      }
    }
  });

  it("uses the timeout a caller gives", async () => {
    installFakeGraph().on("GET", "/me", { json: {} });
    const spy = vi.spyOn(AbortSignal, "timeout");
    await graphRequest(TOKEN, "/me", { timeoutMs: 7000 });
    expect(spy).toHaveBeenCalledWith(7000);
    spy.mockRestore();
  });

  it("retries 503 and 504 without Retry-After using a doubling wait", async () => {
    const fake = installFakeGraph().on("GET", "/me", [throttledReply(null, 503), throttledReply(null, 504), { json: {} }]);
    const t = timing();
    await graphRequest(TOKEN, "/me", t);
    expect(fake.requests).toHaveLength(3);
    expect(t.waits).toEqual([1000, 2000]);
  });

  it("does not retry other errors, and a caller can narrow the retry statuses", async () => {
    const fake = installFakeGraph().on("GET", "/gone", graphErrorReply(404, "ErrorItemNotFound")).on("POST", "/slow", throttledReply(null, 504));
    const t = timing();
    await expect(graphRequest(TOKEN, "/gone", t)).rejects.toMatchObject({ status: 404, code: "ErrorItemNotFound" });
    await expect(graphRequest(TOKEN, "/slow", { ...t, method: "POST", body: {}, retryStatuses: [429, 503] })).rejects.toMatchObject({ status: 504 });
    expect(fake.requests).toHaveLength(2);
    expect(t.waits).toEqual([]);
  });

  it("returns an allowed status instead of throwing", async () => {
    installFakeGraph().on("GET", "/x", graphErrorReply(404, "ErrorItemNotFound"));
    expect((await graphRequest(TOKEN, "/x", { allowStatus: [404] })).status).toBe(404);
  });

  it("never puts the token or the response body in the error", async () => {
    installFakeGraph().on("GET", "/me", { status: 401, json: { error: { code: "InvalidAuthenticationToken", message: "token " + TOKEN + " is bad" } } });
    const err = (await graphRequest(TOKEN, "/me").catch((e: unknown) => e)) as GraphError;
    expect(err.code).toBe("InvalidAuthenticationToken");
    expect(JSON.stringify({ message: err.message, code: err.code, status: err.status })).not.toContain(TOKEN);
  });

  it("keeps only a short identifier as the error code", async () => {
    installFakeGraph().on("GET", "/me", { status: 400, json: { error: { code: "free text with spaces and a secret" } } });
    const err = (await graphRequest(TOKEN, "/me").catch((e: unknown) => e)) as GraphError;
    expect(err.code).toBeNull();
  });
});
