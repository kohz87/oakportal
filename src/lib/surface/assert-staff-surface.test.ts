import { afterEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";
import { assertStaffSurface } from "./assert-staff-surface";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("assertStaffSurface", () => {
  it("passes on the staff surface", () => {
    vi.stubEnv("APP_SURFACE", "staff");
    expect(() => assertStaffSurface()).not.toThrow();
  });

  it("passes when APP_SURFACE is unset", () => {
    vi.stubEnv("APP_SURFACE", undefined as unknown as string);
    expect(() => assertStaffSurface()).not.toThrow();
  });

  it("throws PermissionError on the public surface", () => {
    vi.stubEnv("APP_SURFACE", "public");
    expect(() => assertStaffSurface()).toThrow(PermissionError);
  });
});
