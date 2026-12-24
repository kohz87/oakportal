import { afterEach, describe, expect, it, vi } from "vitest";
import { askWorkState } from "./ask-work-state";
import { scoreWorkPath } from "./score-work-path";

// A made-up secret: the bytes are the text "0123456789abcdef0123456789abcdef".
const SECRET = "whsec_" + Buffer.from("0123456789abcdef".repeat(2)).toString("base64");
const TRIGGER = "http://127.0.0.1:8740/hooks/trg_zz";
const ask = (fetchImpl: typeof fetch, over: object = {}) => askWorkState({ triggerUrl: TRIGGER, secret: SECRET, workId: "job_7", fetchImpl, ...over });
const answer = (body: string, status = 200) => vi.fn<typeof fetch>(async () => new Response(body, { status }));

afterEach(() => vi.useRealTimers());

describe("asking Score how a job stands", () => {
  it("sends a signed GET to /hooks/<trigger>/work/<job>", async () => {
    const fetchImpl = answer('{"state":"working"}');
    expect(await ask(fetchImpl, { webhookId: "msg_zz_ux_test", timestamp: 1782260000 })).toBe("working");
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("http://127.0.0.1:8740/hooks/trg_zz/work/job_7");
    expect(init).toMatchObject({ method: "GET", redirect: "manual" });
    expect(init!.body).toBeUndefined();
    // Worked out outside this code, with openssl and again with Python:
    // printf '%s' 'msg_zz_ux_test.1782260000.GET /hooks/trg_zz/work/job_7' | openssl dgst -sha256 -hmac '0123456789abcdef0123456789abcdef' -binary | base64
    expect(init!.headers).toEqual({ "webhook-id": "msg_zz_ux_test", "webhook-timestamp": "1782260000", "webhook-signature": "v1,a081knyhEmxI9JSwy6JXNzV9Vx03wPbXV4TKDSWNtIc=" });
  });

  it("uses a new id each time", async () => {
    const fetchImpl = answer('{"state":"queued"}');
    await ask(fetchImpl);
    await ask(fetchImpl);
    const ids = fetchImpl.mock.calls.map(([, init]) => (init!.headers as Record<string, string>)["webhook-id"]);
    expect(new Set(ids).size).toBe(2);
  });

  it.each(["queued", "working", "waiting", "ended"])("reads %s", async (state) => {
    expect(await ask(answer(JSON.stringify({ state })))).toBe(state);
  });

  it.each([
    ["an older Score's 404", '{"error":"not found"}', 404],
    ["a 404 that names a state", '{"state":"working"}', 404],
    ["a redirect", "", 302],
    ["wrong JSON", '{"state":', 200],
    ["a list", '["working"]', 200],
    ["another word", '{"state":"done"}', 200],
    ["a word in capitals", '{"state":"WORKING"}', 200],
    ["no state", "{}", 200],
  ])("says nothing for %s", async (_name, body, status) => {
    expect(await ask(answer(body, status))).toBeNull();
  });

  it("says nothing when Score cannot be reached, the secret is malformed or the address is refused", async () => {
    expect(await ask(vi.fn<typeof fetch>(async () => Promise.reject(new TypeError("fetch failed"))))).toBeNull();
    const fetchImpl = answer('{"state":"working"}');
    expect(await ask(fetchImpl, { secret: "nope" })).toBeNull();
    expect(await ask(fetchImpl, { triggerUrl: "https://169.254.169.254/hooks/trg_zz" })).toBeNull();
    expect(await ask(fetchImpl, { triggerUrl: "http://example.com/hooks/trg_zz" })).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("gives up after 2 seconds even when the call never ends", async () => {
    vi.useFakeTimers();
    let done: unknown = "waiting";
    void ask(vi.fn<typeof fetch>(() => new Promise(() => undefined))).then((state) => (done = state));
    await vi.advanceTimersByTimeAsync(1_990);
    expect(done).toBe("waiting");
    await vi.advanceTimersByTimeAsync(20);
    expect(done).toBeNull();
  });
});

describe("scoreWorkPath", () => {
  it("uses the trigger's id and nothing else of its address", () => {
    expect(scoreWorkPath("https://score.example.test:8741/hooks/trg_1/?x=1", "q-2")).toBe("/hooks/trg_1/work/q-2");
  });
  it.each(["../../admin", "..", "a/b", "a?b", "a b", "", "é", "a%2Fb"])("refuses the id %j", (id) => {
    expect(scoreWorkPath(TRIGGER, id)).toBeNull();
  });
  it.each(["https://score.example.test/other/trg_1", "https://score.example.test/hooks/", "https://score.example.test/hooks/a/b", "not an address"])("refuses the address %s", (url) => {
    expect(scoreWorkPath(url, "job_1")).toBeNull();
  });
});
