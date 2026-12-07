import { afterEach, describe, expect, it, vi } from "vitest";
import { hashPassword } from "./hash-password";

const costOf = async () => (await hashPassword("Start-Password-1")).slice(0, 7);

describe("hashPassword cost", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the cheap cost 4 in the test environment", async () => {
    expect(await costOf()).toBe("$2b$04$");
  });

  it("uses cost 12 when NODE_ENV is test but Vitest is not running", async () => {
    vi.stubEnv("VITEST", "");
    expect(await costOf()).toBe("$2b$12$");
  });

  it("uses cost 12 when OAKPORTAL_FULL_PASSWORD_COST is 1", async () => {
    vi.stubEnv("OAKPORTAL_FULL_PASSWORD_COST", "1");
    expect(await costOf()).toBe("$2b$12$");
  });
});
