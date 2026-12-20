import { describe, expect, it } from "vitest";
import { buildFormDraftCookie } from "./build-form-draft-cookie";

describe("buildFormDraftCookie", () => {
  it("is a session cookie while it holds a draft: no expiry, so a closed browser forgets it", () => {
    const cookie = buildFormDraftCookie("pf-1", "tok");
    expect(cookie).toContain("oak_fd_pf-1=tok");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).not.toMatch(/Max-Age|Expires/);
  });

  it("removes itself when there is no draft", () => {
    expect(buildFormDraftCookie("pf-1", null)).toContain("Max-Age=0");
  });
});
