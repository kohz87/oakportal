import { describe, expect, it } from "vitest";
import { fileResponse } from "./file-response";

describe("fileResponse", () => {
  it("builds a response for a name with a curly apostrophe, en dash and Chinese", () => {
    const res = fileResponse(new Uint8Array([1]), "application/pdf", "Mei Ling\u{2019}s \u{2013} \u{5408}\u{540c}.pdf", false);
    expect(res.headers.get("Content-Disposition")).toContain("filename*=UTF-8''Mei%20Ling%E2%80%99s");
  });
});
