import { describe, expect, it } from "vitest";
import { NAME_CHECK_BODY_MAX_BYTES } from "./name-check-body-limit";
import { readNameCheckBody } from "./read-name-check-body";

const post = (body: string, length: string | null) => {
  const headers = new Headers({ "content-type": "application/json" });
  if (length !== null) headers.set("content-length", length);
  return new Request("https://portal.example.test/f/x/name-check", { method: "POST", headers, body });
};

describe("readNameCheckBody", () => {
  it("reads a body within the limit", async () => {
    const text = JSON.stringify({ fieldKey: "company_name", name: "ZZUXTEST" });
    expect(await readNameCheckBody(post(text, String(Buffer.byteLength(text))))).toEqual({ ok: true, text });
  });

  it("asks for a declared length", async () => {
    expect(await readNameCheckBody(post("{}", null))).toEqual({ ok: false, status: 411 });
  });

  it("refuses a declared length over the limit without reading it", async () => {
    expect(await readNameCheckBody(post("{}", String(NAME_CHECK_BODY_MAX_BYTES + 1)))).toEqual({ ok: false, status: 413 });
  });

  it("refuses a body that is longer than its declared length says, once it passes the limit", async () => {
    const big = "x".repeat(NAME_CHECK_BODY_MAX_BYTES * 2);
    expect(await readNameCheckBody(post(big, "10"))).toEqual({ ok: false, status: 413 });
  });
});
