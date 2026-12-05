import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { UpdateCheck } from "@/lib/version/update-check-types";

vi.mock("./CheckNowButton", () => ({ CheckNowButton: () => <button>Check now</button> }));

import { AboutPanel } from "./AboutPanel";

const HASH = "0123456789abcdef0123456789abcdef01234567";
const build = { version: "0.2.0", commit: HASH, commitShort: "0123456", builtAt: "2026-12-05T06:05:00.000Z" };
const base: UpdateCheck = { status: "up_to_date", message: "Up to date", checkedAt: "2026-12-05T06:10:00.000Z", current: { version: "0.2.0", commit: "0123456", builtAt: build.builtAt }, latest: null };
const html = (check: UpdateCheck | null, canCheck = true) => renderToStaticMarkup(<AboutPanel build={build} repo="kohz87/oakportal" check={check} canCheck={canCheck} />);

describe("AboutPanel", () => {
  it("shows the version, the linked commit and the build time (Singapore time)", () => {
    const out = html(base);
    expect(out).toContain("Oakportal 0.2.0");
    expect(out).toContain('href="https://github.com/kohz87/oakportal/commit/' + HASH + '"');
    expect(out).toContain(">0123456<");
    expect(out).toContain("Built 5 Dec 2026, 14:05");
    expect(out).toContain("Last checked 5 Dec 2026, 14:10");
    expect(out).toContain("Check now");
  });

  it("says up to date in green", () => {
    expect(html(base)).toContain("t-green");
  });

  it("offers What's new in amber when an update exists", () => {
    const out = html({ ...base, status: "update_available", message: "Version 0.3.0 is available", latest: { version: "0.3.0", tag: "v0.3.0", url: "https://github.com/kohz87/oakportal/releases/tag/v0.3.0" } });
    expect(out).toContain("Version 0.3.0 is available");
    expect(out).toContain("t-amber");
    expect(out).toContain('href="https://github.com/kohz87/oakportal/releases/tag/v0.3.0"');
    expect(out).toContain("What&#x27;s new");
  });

  it("covers the other states", () => {
    expect(html({ ...base, status: "ahead", message: "This build is newer than the last release (0.2.0)" })).toContain("This build is newer than the last release (0.2.0)");
    expect(html({ ...base, status: "no_releases", message: "No releases on GitHub yet" })).toContain("No releases on GitHub yet");
    expect(html({ ...base, status: "unavailable", message: "Couldn't reach GitHub. Try again later." })).toContain("Try again later.");
    expect(html(null)).toContain("Not checked yet. Press Check now");
    const noButton = html(null, false);
    expect(noButton).toContain("Not checked yet.");
    expect(noButton).not.toContain("Check now");
  });

  it("when switched off, says so and offers no Check now or last-checked time", () => {
    const out = html({ ...base, status: "off", message: "Update checks are switched off (UPDATE_CHECK_ENABLED=false)" });
    expect(out).toContain("Update checks are switched off (UPDATE_CHECK_ENABLED=false)");
    expect(out).not.toContain("Check now");
    expect(out).not.toContain("Last checked");
  });

  it("explains a build whose version cannot be compared, without Check now", () => {
    const out = html({ ...base, status: "unknown_version", message: "This build's version (0.3.0-rc.1) isn't a release number, so it can't be compared." });
    expect(out).toContain("isn&#x27;t a release number");
    expect(out).not.toContain("Check now");
  });

  it("hides Check now from people without the permission", () => {
    expect(html(base, false)).not.toContain("Check now");
  });

  it("shows how to update, and has no update button", () => {
    const out = html(base);
    expect(out).toContain("<details");
    expect(out).toContain("git pull --ff-only");
    expect(out).toContain("npx prisma migrate deploy");
    expect(out).not.toMatch(/>Update now|>Install update/);
  });

  it("leaves the commit unlinked when the build has none or no repository is set", () => {
    expect(renderToStaticMarkup(<AboutPanel build={{ ...build, commit: null, commitShort: null }} repo="kohz87/oakportal" check={base} canCheck />)).not.toContain("/commit/");
    expect(renderToStaticMarkup(<AboutPanel build={build} repo={null} check={base} canCheck />)).not.toContain("/commit/");
  });
});
