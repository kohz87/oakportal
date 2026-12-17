import { describe, expect, it } from "vitest";
import { isMissingFileError } from "./is-missing-file-error";

describe("isMissingFileError", () => {
  it("is true for a file-not-found error and false for anything else", () => {
    expect(isMissingFileError(Object.assign(new Error("gone"), { code: "ENOENT" }))).toBe(true);
    expect(isMissingFileError(Object.assign(new Error("denied"), { code: "EACCES" }))).toBe(false);
    expect(isMissingFileError(new Error("Stored file failed its checksum."))).toBe(false);
    expect(isMissingFileError(null)).toBe(false);
  });
});
