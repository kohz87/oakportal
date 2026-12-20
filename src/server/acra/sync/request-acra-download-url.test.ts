import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestAcraDownloadUrl } from "./request-acra-download-url";
import { openAcraDownloadStream } from "./open-acra-download-stream";

const DATASET = "d_8575e84912df3c28995b8e6e0e05205a";
const SIGNED = "https://s3.ap-southeast-1.amazonaws.com/table-downloads-ingest.data.gov.sg/zz-ux-test.csv?X-Amz-Signature=zz";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

let calls: { url: string; headers: Record<string, string> }[];

function routeFetch(routes: (url: string, call: number) => Response): void {
  calls = [];
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    calls.push({ url, headers });
    return routes(url, calls.length);
  }));
}

beforeEach(() => {
  process.env.ACRA_SYNC_SLEEP_MS = "0";
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.ACRA_SYNC_SLEEP_MS;
});

describe("requestAcraDownloadUrl", () => {
  it("takes the URL from initiate-download and sends the key only to the API", async () => {
    routeFetch(() => json({ data: { status: "DOWNLOAD_READY", url: SIGNED } }));
    await expect(requestAcraDownloadUrl(DATASET, "ZZ-KEY-123")).resolves.toBe(SIGNED);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe("https://api-open.data.gov.sg/v1/public/api/datasets/" + DATASET + "/initiate-download");
    expect(calls[0]!.headers["x-api-key"]).toBe("ZZ-KEY-123");
  });

  it("sends no key header when there is no key", async () => {
    routeFetch(() => json({ data: { url: SIGNED } }));
    await requestAcraDownloadUrl(DATASET, null);
    expect(calls[0]!.headers["x-api-key"]).toBeUndefined();
  });

  it("polls while the file is being prepared", async () => {
    routeFetch((url) => {
      if (url.endsWith("/initiate-download")) return json({ data: { status: "DOWNLOAD_PROCESSING" } }, 202);
      if (url.endsWith("/poll-download") && calls.length < 4) return json({ data: { status: "DOWNLOAD_PROCESSING" } });
      return json({ data: { status: "DOWNLOAD_READY", url: SIGNED } });
    });
    await expect(requestAcraDownloadUrl(DATASET, null)).resolves.toBe(SIGNED);
    expect(calls.map((call) => call.url.split("/").pop())).toEqual(["initiate-download", "poll-download", "poll-download", "poll-download"]);
  });

  it("refuses a URL on a host that is not allowed, and does not download it", async () => {
    routeFetch(() => json({ data: { url: "https://evil.example/acra.csv" } }));
    await expect(requestAcraDownloadUrl(DATASET, null)).rejects.toThrow("not on an allowed host");
  });

  it("fails on an unexpected status and on a poll that never finishes", async () => {
    routeFetch(() => json({ data: { status: "DOWNLOAD_FAILED" } }));
    await expect(requestAcraDownloadUrl(DATASET, null)).rejects.toThrow("unexpected status: DOWNLOAD_FAILED");

    routeFetch((url) => (url.endsWith("/initiate-download") ? json({}, 500) : json({ data: { status: "DOWNLOAD_PROCESSING" } })));
    await expect(requestAcraDownloadUrl(DATASET, null)).rejects.toThrow("did not become ready");
  });
});

describe("openAcraDownloadStream", () => {
  it("downloads with no key, refuses redirects, and streams the body", async () => {
    let seen: RequestInit | undefined;
    vi.stubGlobal("fetch", vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      seen = init;
      return new Response("uen,name\n1,ZZ UX TEST A\n", { status: 200 });
    }));
    const body = await openAcraDownloadStream(DATASET, SIGNED, new AbortController().signal);
    expect(seen?.redirect).toBe("error");
    expect(new Headers(seen?.headers).has("x-api-key")).toBe(false);
    expect(await new Response(body).text()).toBe("uen,name\n1,ZZ UX TEST A\n");
  });

  it("refuses a URL off the allowed hosts before any request", async () => {
    vi.stubGlobal("fetch", vi.fn());
    await expect(openAcraDownloadStream(DATASET, "http://files.data.gov.sg/a.csv", new AbortController().signal)).rejects.toThrow(
      "not on an allowed host",
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
