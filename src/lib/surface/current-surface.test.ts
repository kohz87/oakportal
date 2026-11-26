import { afterEach, describe, expect, it, vi } from "vitest";
import { currentSurface } from "./current-surface";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("currentSurface", () => {
  it("defaults to staff when APP_SURFACE is unset or empty", () => {
    vi.stubEnv("APP_SURFACE", undefined as unknown as string);
    expect(currentSurface()).toBe("staff");
    vi.stubEnv("APP_SURFACE", "");
    expect(currentSurface()).toBe("staff");
  });

  it("returns staff for APP_SURFACE=staff", () => {
    vi.stubEnv("APP_SURFACE", "staff");
    expect(currentSurface()).toBe("staff");
  });

  it("returns public for APP_SURFACE=public", () => {
    vi.stubEnv("APP_SURFACE", "public");
    expect(currentSurface()).toBe("public");
  });

  it("throws on any other value instead of guessing", () => {
    vi.stubEnv("APP_SURFACE", "Public");
    expect(() => currentSurface()).toThrow('APP_SURFACE must be "staff" or "public"');
    vi.stubEnv("APP_SURFACE", "admin");
    expect(() => currentSurface()).toThrow();
  });
});
