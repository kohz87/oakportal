import { afterEach, describe, expect, it, vi } from "vitest";
import { createUpdateChecker } from "./create-update-checker";
import { failureKindOf } from "./failure-kind-of";
import { failureReasonOf } from "./failure-reason-of";
import { fetchReleaseTags, UPDATE_MAX_BODY_BYTES } from "./fetch-release-tags";
import { makeUpdateCheck } from "./make-update-check";
import { parseReleaseTag } from "./parse-release-tag";
import type { FailureKind, UpdateFetcher } from "./update-check-types";

const build = { version: "0.2.0", commit: "0".repeat(40), commitShort: "0000000", builtAt: "2026-12-05T06:05:00.000Z" };
const on = { on: true, repo: "kohz87/oakportal", warning: null } as const;
const tagBody = (...names: string[]) => JSON.stringify(names.map((name) => ({ name, commit: { sha: "x" } })));
const answer = (body: string, init?: ResponseInit) => new Response(body, init);
const NOW = new Date("2026-12-05T06:10:00Z");

afterEach(() => vi.useRealTimers());

describe("makeUpdateCheck", () => {
  const status = (version: string, tags: string[] | null, failure?: FailureKind) => {
    const running = parseReleaseTag("v" + version) ?? [0, 0, 0];
    return makeUpdateCheck({ build: { ...build, version }, running, repo: "kohz87/oakportal", now: NOW, tags, failure, previousLatest: null });
  };

  it("says up to date, update available, ahead, no releases", () => {
    expect(status("0.2.0", ["v0.2.0", "v0.1.0"])).toMatchObject({ status: "up_to_date", message: "Up to date" });
    const newer = status("0.2.0", ["v0.1.0", "v0.10.0", "v0.3.0-rc.1"]);
    expect(newer).toMatchObject({ status: "update_available", message: "Version 0.10.0 is available" });
    expect(newer.latest).toEqual({ version: "0.10.0", tag: "v0.10.0", url: "https://github.com/kohz87/oakportal/releases/tag/v0.10.0" });
    expect(status("0.3.0", ["v0.2.0"])).toMatchObject({ status: "ahead", message: "This build is newer than the last release (0.2.0)" });
    expect(status("0.2.0", ["main", "v0.3.0-rc.1"])).toMatchObject({ status: "no_releases", latest: null });
  });

  it("explains a failure: missing repository, request limit, anything else", () => {
    expect(status("0.2.0", null, "not_found").message).toBe("GitHub has no repository kohz87/oakportal. Check UPDATE_CHECK_REPO.");
    expect(status("0.2.0", null, "rate_limited").message).toBe("GitHub's request limit was reached. Oakportal will try again later.");
    expect(status("0.2.0", null)).toMatchObject({ status: "unavailable", message: "Couldn't reach GitHub. Try again later." });
  });

  it("describes the running build", () => {
    expect(status("0.2.0", []).current).toEqual({ version: "0.2.0", commit: "0000000", builtAt: "2026-12-05T06:05:00.000Z" });
    expect(status("0.2.0", []).checkedAt).toBe("2026-12-05T06:10:00.000Z");
  });
});

describe("fetchReleaseTags", () => {
  it("asks GitHub the way the brief says", async () => {
    const fetcher = vi.fn<UpdateFetcher>(async () => answer(tagBody("v1.0.0")));
    expect(await fetchReleaseTags("kohz87/oakportal", fetcher)).toEqual(["v1.0.0"]);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe("https://api.github.com/repos/kohz87/oakportal/tags?per_page=100");
    expect(init).toMatchObject({ headers: { Accept: "application/vnd.github+json", "User-Agent": "Oakportal-update-check" }, redirect: "error", credentials: "omit" });
  });

  it("refuses an HTTP error, bad JSON, the wrong shape and an oversized answer", async () => {
    const bad = [answer("{}", { status: 403 }), answer("not json"), answer('{"name":"v1.0.0"}'), answer("x".repeat(UPDATE_MAX_BODY_BYTES + 1)), answer("[]", { headers: { "content-length": String(UPDATE_MAX_BODY_BYTES + 1) } })];
    for (const response of bad) await expect(fetchReleaseTags("a/b", async () => response)).rejects.toThrow();
  });

  it("carries the HTTP status so a 404 and a rate limit can be told apart, and cancels the body", async () => {
    for (const [status, kind] of [[404, "not_found"], [403, "rate_limited"], [429, "rate_limited"], [500, "other"]] as const) {
      const cancel = vi.fn();
      const body = new ReadableStream({ start: (c) => c.enqueue(new Uint8Array([1])), cancel });
      const error = await fetchReleaseTags("a/b", async () => new Response(body, { status })).catch((err: unknown) => err);
      expect(failureKindOf(error)).toBe(kind);
      expect(cancel).toHaveBeenCalled();
    }
  });

  it("cancels the body of an oversized answer before reading it", async () => {
    const cancel = vi.fn();
    const body = new ReadableStream({ start: (c) => c.enqueue(new Uint8Array([1])), cancel });
    const response = new Response(body, { headers: { "content-length": String(UPDATE_MAX_BODY_BYTES + 1) } });
    await expect(fetchReleaseTags("a/b", async () => response)).rejects.toThrow("too large");
    expect(cancel).toHaveBeenCalled();
  });

  it("names the cause of a network failure for the log", () => {
    expect(failureReasonOf(new TypeError("fetch failed", { cause: Object.assign(new Error("getaddrinfo"), { code: "ENOTFOUND" }) }))).toBe("ENOTFOUND");
    expect(failureReasonOf(Object.assign(new Error("aborted"), { name: "AbortError" }))).toBe("timeout");
    expect(failureReasonOf(new TypeError("redirect mode is set to error"))).toBe("redirect mode is set to error");
    expect(failureReasonOf("x")).toBe("unknown");
  });

  it("gives up after the time limit", async () => {
    const hang: UpdateFetcher = (_url, init) => new Promise((_ok, fail) => init.signal.addEventListener("abort", () => fail(new Error("aborted"))));
    await expect(fetchReleaseTags("a/b", hang, 20)).rejects.toThrow("aborted");
  });
});

describe("createUpdateChecker", () => {
  function setup(responses: Array<() => Response | Promise<Response>>, version = "0.2.0") {
    let now = Date.parse("2026-12-05T06:10:00Z");
    let calls = 0;
    const fetcher: UpdateFetcher = async () => {
      const make = responses[Math.min(calls, responses.length - 1)]!;
      calls += 1;
      return make();
    };
    const checker = createUpdateChecker({ settings: on, build: { ...build, version }, fetcher, clock: () => now });
    return { checker, calls: () => calls, advance: (ms: number) => { now += ms; } };
  }
  const ok = (...names: string[]) => () => answer(tagBody(...names));
  const down = () => answer("", { status: 503 });
  const MIN = 60_000;

  it("knows nothing until a check runs, and makes no request for peek", () => {
    const t = setup([ok("v0.3.0")]);
    expect(t.checker.peek()).toBeNull();
    expect(t.calls()).toBe(0);
  });

  it("checks now once a minute: a second press inside the minute gets the saved answer", async () => {
    const t = setup([ok("v0.3.0"), ok("v0.4.0")]);
    const first = await t.checker.checkNow();
    expect(first.check?.latest?.version).toBe("0.3.0");
    expect(first.fresh).toBe(true);
    t.advance(59_000);
    const second = await t.checker.checkNow();
    expect(second.check?.latest?.version).toBe("0.3.0");
    expect(second.fresh).toBe(false);
    expect(t.calls()).toBe(1);
    t.advance(2_000);
    expect((await t.checker.checkNow()).check?.latest?.version).toBe("0.4.0");
    expect(t.calls()).toBe(2);
  });

  it("shares one request between presses at the same moment", async () => {
    const t = setup([ok("v0.3.0")]);
    await Promise.all([t.checker.checkNow(), t.checker.checkNow()]);
    expect(t.calls()).toBe(1);
  });

  it("keeps a good answer for an hour, then refreshes in the background", async () => {
    const t = setup([ok("v0.3.0"), ok("v0.4.0")]);
    t.checker.refreshIfStale();
    await vi.waitFor(() => expect(t.checker.peek()?.status).toBe("update_available"));
    t.advance(59 * MIN);
    t.checker.refreshIfStale();
    expect(t.calls()).toBe(1);
    t.advance(2 * MIN);
    t.checker.refreshIfStale();
    await vi.waitFor(() => expect(t.checker.peek()?.latest?.version).toBe("0.4.0"));
    expect(t.calls()).toBe(2);
  });

  it("waits 30 minutes after a failure, then 1 h, 2 h, 4 h, then 6 h at most, for background checks", async () => {
    const t = setup([down]);
    await t.checker.checkNow();
    let expected = 1;
    for (const wait of [30, 60, 120, 240, 360, 360]) {
      t.advance((wait - 1) * MIN);
      t.checker.refreshIfStale();
      expect(t.calls()).toBe(expected);
      t.advance(2 * MIN);
      t.checker.refreshIfStale();
      expected += 1;
      await vi.waitFor(() => expect(t.calls()).toBe(expected));
      await new Promise((done) => setTimeout(done, 0));
    }
  });

  it("lets Check now try again after a minute even while the background waits", async () => {
    const t = setup([down, ok("v0.3.0")]);
    await t.checker.checkNow();
    t.advance(61_000);
    expect((await t.checker.checkNow()).check?.status).toBe("update_available");
    t.advance(31 * MIN);
    t.checker.refreshIfStale();
    expect(t.calls()).toBe(2);
  });

  it("a failed check keeps the last good latest version but says it failed", async () => {
    const t = setup([ok("v0.3.0"), down]);
    await t.checker.checkNow();
    t.advance(61_000);
    const { check } = await t.checker.checkNow();
    expect(check).toMatchObject({ status: "unavailable", message: "Couldn't reach GitHub. Try again later.", latest: { version: "0.3.0" } });
    expect(check?.checkedAt).toBe("2026-12-05T06:11:01.000Z");
  });

  it("turns a network failure into unavailable without throwing", async () => {
    const checker = createUpdateChecker({ settings: on, build, fetcher: async () => { throw new Error("offline"); } });
    expect((await checker.checkNow()).check?.status).toBe("unavailable");
  });

  it("never makes a request for a build whose version is not plain X.Y.Z", async () => {
    for (const version of ["0.3.0-rc.1", "unknown", "1.2"]) {
      const t = setup([ok("v9.0.0")], version);
      t.checker.refreshIfStale();
      const { check } = await t.checker.checkNow();
      expect(check).toMatchObject({ status: "unknown_version", message: "This build's version (" + version + ") isn't a release number, so it can't be compared." });
      expect(t.checker.peek()?.status).toBe("unknown_version");
      expect(t.calls()).toBe(0);
    }
  });

  it("makes no request when switched off", async () => {
    const fetcher = vi.fn<UpdateFetcher>();
    const checker = createUpdateChecker({ settings: { on: false, reason: "UPDATE_CHECK_ENABLED=false", warning: null }, build, fetcher });
    checker.refreshIfStale();
    expect((await checker.checkNow()).check).toMatchObject({ status: "off", message: "Update checks are switched off (UPDATE_CHECK_ENABLED=false)" });
    expect(checker.peek()?.status).toBe("off");
    expect(fetcher).not.toHaveBeenCalled();
  });
});
