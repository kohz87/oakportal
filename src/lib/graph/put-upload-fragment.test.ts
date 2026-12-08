import { afterEach, describe, expect, it } from "vitest";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../../../tests/helpers/fake-graph/install-fake-graph";
import { throttledReply } from "../../../tests/helpers/fake-graph/throttled-reply";
import { GraphError } from "./graph-error";
import { putUploadFragment } from "./put-upload-fragment";

afterEach(() => expectAllScripted());

const UPLOAD = "https://contoso.sharepoint.example/up/session-1";
const bytes = new Uint8Array(10).fill(7);

describe("putUploadFragment", () => {
  it("puts the bytes with a Content-Range and no Authorization header", async () => {
    const fake = installFakeGraph().on("PUT", UPLOAD, { status: 202, json: { nextExpectedRanges: ["10-"] } });
    const result = await putUploadFragment(UPLOAD, { bytes, start: 0, total: 25 });
    expect(result.status).toBe(202);
    const [call] = fake.requests;
    expect(call?.kind).toBe("other");
    expect(call?.headers.authorization).toBeUndefined();
    expect(call?.headers["content-range"]).toBe("bytes 0-9/25");
    expect(call?.headers["content-length"]).toBe("10");
    expect(call?.bytes).toEqual(bytes);
  });

  it("returns the item of the last fragment", async () => {
    installFakeGraph().on("PUT", UPLOAD, { status: 201, json: { id: "item-1" } });
    expect(await putUploadFragment(UPLOAD, { bytes, start: 15, total: 25 })).toEqual({ status: 201, json: { id: "item-1" } });
  });

  it("retries a throttled fragment", async () => {
    const fake = installFakeGraph().on("PUT", UPLOAD, [throttledReply(1), { status: 202 }]);
    const waits: number[] = [];
    await putUploadFragment(UPLOAD, { bytes, start: 0, total: 25 }, { sleep: async (ms) => void waits.push(ms) });
    expect(fake.requests).toHaveLength(2);
    expect(waits).toEqual([1000]);
  });

  it("raises a GraphError with the status for a refused fragment", async () => {
    installFakeGraph().on("PUT", UPLOAD, { status: 416 });
    await expect(putUploadFragment(UPLOAD, { bytes, start: 0, total: 25 })).rejects.toMatchObject({ status: 416 });
  });

  it("refuses an address that is not a plain https name, before any request", async () => {
    const fake = installFakeGraph();
    for (const url of ["http://contoso.sharepoint.example/up/1", "https://127.0.0.1/up/1", "https://[::1]/up/1", "https://localhost/up/1", "https://user:pw@contoso.example/up/1", "nope"]) {
      await expect(putUploadFragment(url, { bytes, start: 0, total: 10 })).rejects.toBeInstanceOf(GraphError);
    }
    expect(fake.requests).toHaveLength(0);
  });
});
