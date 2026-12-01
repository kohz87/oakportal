import { describe, expect, it } from "vitest";
import { isCodeFileName } from "./is-code-file-name";

describe("isCodeFileName", () => {
  it("spots uuid and hex names, with or without an extension", () => {
    expect(isCodeFileName("39fa0ed3-5b1c-4e0a-9d7e-0c2b1a3f4e5d.pdf")).toBe(true);
    expect(isCodeFileName("39fa0ed35b1c4e0a9d7e0c2b1a3f4e5d")).toBe(true);
    expect(isCodeFileName("A1B2C3D4E5F60718.PDF")).toBe(true);
  });
  it("keeps names a person would recognise", () => {
    expect(isCodeFileName("Annual return 2026.pdf")).toBe(false);
    expect(isCodeFileName("bizfile-extract.pdf")).toBe(false);
    expect(isCodeFileName("deadbeefdeadbeef.pdf")).toBe(false);
    expect(isCodeFileName("scan.pdf")).toBe(false);
    expect(isCodeFileName("")).toBe(false);
  });
});
