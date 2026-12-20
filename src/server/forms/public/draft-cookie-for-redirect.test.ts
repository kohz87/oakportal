import { describe, expect, it } from "vitest";
import { draftCookieForRedirect } from "./draft-cookie-for-redirect";
import { readFormDraftCookie } from "./read-form-draft-cookie";

const TOKEN = "A".repeat(43);

describe("draftCookieForRedirect", () => {
  it("remembers the draft of a Continue or Back for this form's pages only", () => {
    const cookie = draftCookieForRedirect("/f/pub-1?draft=" + TOKEN + "&page=p2", "pub-1", true) ?? "";
    expect(cookie).toContain("oak_fd_pub-1=" + TOKEN);
    expect(cookie).toContain("Path=/f/pub-1");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).not.toMatch(/Max-Age|Expires/);
  });
  it("also remembers the draft of a Submit that sent the person on to a page (the address says step=1)", () => {
    expect(draftCookieForRedirect("/f/pub-1?draft=" + TOKEN + "&page=p2&step=1", "pub-1", false)).toContain("oak_fd_pub-1=" + TOKEN);
  });
  it("forgets it once the response is sent", () => {
    expect(draftCookieForRedirect("/f/pub-1?done=1", "pub-1", false)).toContain("Max-Age=0");
  });
  it("leaves the cookie alone for other posts", () => {
    expect(draftCookieForRedirect("/f/pub-1?draft=" + TOKEN + "&msg=saved", "pub-1", false)).toBeNull();
  });
});

describe("readFormDraftCookie", () => {
  it("reads this form's cookie among others, and nothing else", () => {
    expect(readFormDraftCookie("a=1; oak_fd_pub-1=" + TOKEN + "; b=2", "pub-1")).toBe(TOKEN);
    expect(readFormDraftCookie("oak_fd_pub-2=" + TOKEN, "pub-1")).toBeNull();
    expect(readFormDraftCookie("oak_fd_pub-1=not a token!", "pub-1")).toBeNull();
    expect(readFormDraftCookie(null, "pub-1")).toBeNull();
  });
});
