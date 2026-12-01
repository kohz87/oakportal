import { describe, expect, it } from "vitest";
import { scoreLinkUrl } from "./score-link-url";

describe("scoreLinkUrl", () => {
  it("uses the public address when one is set", () => {
    expect(scoreLinkUrl("http://127.0.0.1:8740", { SCORE_PUBLIC_URL: "https://10.1.1.199:8741" })).toBe("https://10.1.1.199:8741/");
  });
  it("gives no link for the server's own loopback address", () => {
    for (const base of ["http://127.0.0.1:8740", "http://localhost:8740/", "http://[::1]:8740"]) expect(scoreLinkUrl(base, {})).toBeNull();
  });
  it("keeps a reachable address, and ignores a public address that is not http(s)", () => {
    expect(scoreLinkUrl("https://score.example.test:8741", {})).toBe("https://score.example.test:8741/");
    expect(scoreLinkUrl("https://score.example.test", { SCORE_PUBLIC_URL: "javascript:alert(1)" })).toBe("https://score.example.test/");
  });
  it("gives no link when Score is not connected, even with a public address set, or the address is unreadable", () => {
    expect(scoreLinkUrl(null, { SCORE_PUBLIC_URL: "https://10.1.1.199:8741" })).toBeNull();
    expect(scoreLinkUrl("not a url", {})).toBeNull();
  });
  it("never offers a loopback address, even as the public address", () => {
    expect(scoreLinkUrl("https://score.example.test", { SCORE_PUBLIC_URL: "http://localhost:8741" })).toBeNull();
  });
});
