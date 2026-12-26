import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

// The pages of the sections were at /setup/partials until 26 Dec 2026: links in old mails and bookmarks still say so.
describe("the old addresses of the sections", () => {
  it("lead to the same page at its new address, and a browser may forget it", async () => {
    const redirects = await nextConfig("phase-production-server").redirects!();
    expect(redirects).toEqual([{ source: "/setup/partials/:path*", destination: "/setup/sections/:path*", permanent: false }]);
  });
});
