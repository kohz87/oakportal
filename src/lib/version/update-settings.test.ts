import { describe, expect, it } from "vitest";
import { readUpdateSettings } from "./read-update-settings";

describe("readUpdateSettings", () => {
  it("is on for kohz87/oakportal by default, with no warning", () => {
    expect(readUpdateSettings({})).toEqual({ on: true, repo: "kohz87/oakportal", warning: null });
    expect(readUpdateSettings({ UPDATE_CHECK_ENABLED: "", UPDATE_CHECK_REPO: "" })).toEqual({ on: true, repo: "kohz87/oakportal", warning: null });
    for (const value of ["true", "1", "yes", "on", " TRUE "]) expect(readUpdateSettings({ UPDATE_CHECK_ENABLED: value })).toMatchObject({ on: true, warning: null });
  });

  it("takes another repository", () => {
    expect(readUpdateSettings({ UPDATE_CHECK_REPO: "acme-co/portal.v2_x" })).toMatchObject({ on: true, repo: "acme-co/portal.v2_x" });
  });

  it("is off for false, 0, no or off in any case, trimmed", () => {
    for (const value of ["false", "FALSE", " False ", "0", "no", "No", "off", "OFF"]) {
      expect(readUpdateSettings({ UPDATE_CHECK_ENABLED: value })).toMatchObject({ on: false, warning: null });
    }
  });

  it("stays on, with a warning, for a value it does not recognise", () => {
    const settings = readUpdateSettings({ UPDATE_CHECK_ENABLED: "flase" });
    expect(settings).toMatchObject({ on: true });
    expect(settings.warning).toMatch(/UPDATE_CHECK_ENABLED/);
  });

  it("is off, with a warning, for a repository that is not owner/name", () => {
    for (const bad of ["oakportal", "a/b/c", "../etc/passwd", "a b/c", "https://github.com/a/b", "a/b?x=1"]) {
      const settings = readUpdateSettings({ UPDATE_CHECK_REPO: bad });
      expect(settings).toMatchObject({ on: false });
      expect(settings.warning).toMatch(/UPDATE_CHECK_REPO/);
    }
  });

  it("refuses . and .. as the owner or the name", () => {
    for (const bad of ["./x", "../x", "a/.", "a/..", "./.", "../.."]) expect(readUpdateSettings({ UPDATE_CHECK_REPO: bad })).toMatchObject({ on: false });
  });
});
