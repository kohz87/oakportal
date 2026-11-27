import { describe, expect, it } from "vitest";
import { shouldAutoStartUpload } from "./should-auto-start-upload";

describe("shouldAutoStartUpload", () => {
  it("starts only when a client is chosen", () => {
    expect(shouldAutoStartUpload("", false)).toBe(false);
    expect(shouldAutoStartUpload("clx1", false)).toBe(true);
  });
  it("keeps an oversize merge batch waiting even with a client", () => {
    expect(shouldAutoStartUpload("clx1", true)).toBe(false);
  });
});
