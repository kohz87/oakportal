import { describe, expect, it } from "vitest";
import { buildDownloadUrl, DOWNLOAD_TTL_MS } from "./build-download-url";
import { checkDownloadSignature } from "./check-download-signature";

const hex = "ab".repeat(32);
const now = Date.parse("2026-11-25T10:00:00Z");

function parts(url: string) {
  const q = new URL(url).searchParams;
  return { a: q.get("a") ?? "", x: q.get("x") ?? "", s: q.get("s") ?? "" };
}

describe("signed download link", () => {
  process.env.ENCRYPTION_KEY = hex;
  const key = Buffer.from(hex, "hex");

  it("builds a link under /verify/<id>/download that checks out before it expires", () => {
    const url = buildDownloadUrl("https://sign.kopi.example/", "OAK-7F3K-29QD", "art1", now);
    expect(url.startsWith("https://sign.kopi.example/verify/OAK-7F3K-29QD/download?")).toBe(true);
    const { a, x, s } = parts(url);
    expect(a).toBe("art1");
    expect(checkDownloadSignature(key, a, x, s, now + 1000)).toBe(true);
  });
  it("rejects an expired link, another artifact, a changed expiry or a bad signature", () => {
    const { a, x, s } = parts(buildDownloadUrl("https://sign.kopi.example", "OAK-7F3K-29QD", "art1", now));
    expect(checkDownloadSignature(key, a, x, s, now + DOWNLOAD_TTL_MS + 2000)).toBe(false);
    expect(checkDownloadSignature(key, "art2", x, s, now)).toBe(false);
    expect(checkDownloadSignature(key, a, String(Number(x) + 100000), s, now)).toBe(false);
    expect(checkDownloadSignature(key, a, x, s.slice(0, -2) + "xx", now)).toBe(false);
    expect(checkDownloadSignature(key, a, "abc", s, now)).toBe(false);
  });
});
