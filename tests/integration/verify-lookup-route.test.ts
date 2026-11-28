import "./load-test-env";
import { describe, expect, it } from "vitest";
import { GET as lookupGet } from "@/app/(public)/verify/lookup/route";

// GET /verify/lookup: the plain form on the certificate page. It only redirects; the ID is trimmed, upper-cased and
// capped at 40 characters, and an empty ID goes to the "unknown" page.
function lookup(query: string): Response {
  return lookupGet(new Request("https://portal.kopi.example/verify/lookup" + query));
}

describe("GET /verify/lookup", () => {
  it("redirects a typed ID to its certificate page, trimmed and upper-cased", () => {
    const res = lookup("?id=%20kl-2026-0041%20");
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/verify/KL-2026-0041");
  });

  it("sends an empty or missing ID to the unknown page", () => {
    expect(lookup("").headers.get("location")).toBe("/verify/unknown");
    expect(lookup("?id=").headers.get("location")).toBe("/verify/unknown");
    expect(lookup("?id=%20%20").headers.get("location")).toBe("/verify/unknown");
  });

  it("caps the ID at 40 characters and encodes it in the redirect", () => {
    const long = "a".repeat(60);
    expect(lookup("?id=" + long).headers.get("location")).toBe("/verify/" + "A".repeat(40));
    expect(lookup("?id=" + encodeURIComponent("ab/cd?x")).headers.get("location")).toBe("/verify/AB%2FCD%3FX");
  });
});
