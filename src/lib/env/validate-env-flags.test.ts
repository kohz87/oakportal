import { describe, expect, it } from "vitest";
import { validateEnv } from "./validate-env";

const GOOD_ENV = {
  DATABASE_URL: "postgresql://oakportal:pw@127.0.0.1:5434/oakportal?schema=public",
  SESSION_SECRET: "s".repeat(40),
  ENCRYPTION_KEY: "ab".repeat(32),
};

describe("validateEnv switches, ports and log level", () => {
  it("accepts true and false for TRUST_PROXY and MCP_ALLOW_LAN", () => {
    expect(validateEnv({ ...GOOD_ENV, TRUST_PROXY: "true", MCP_ALLOW_LAN: "false" })).toEqual({ ok: true });
  });

  it("refuses TRUST_PROXY=True, which the app would silently read as false", () => {
    expect(() => validateEnv({ ...GOOD_ENV, TRUST_PROXY: "True" })).toThrow("TRUST_PROXY must be true or false");
    expect(() => validateEnv({ ...GOOD_ENV, MCP_ALLOW_LAN: "yes" })).toThrow("MCP_ALLOW_LAN must be true or false");
  });

  it("checks the ports", () => {
    expect(validateEnv({ ...GOOD_ENV, PORT: "3100", PUBLIC_PORT: "3443" })).toEqual({ ok: true });
    expect(() => validateEnv({ ...GOOD_ENV, PORT: "abc" })).toThrow("PORT must be a port number");
    expect(() => validateEnv({ ...GOOD_ENV, PUBLIC_PORT: "70000" })).toThrow("PUBLIC_PORT must be a port number");
  });

  it("checks the log level", () => {
    expect(validateEnv({ ...GOOD_ENV, LOG_LEVEL: "Debug" })).toEqual({ ok: true });
    expect(() => validateEnv({ ...GOOD_ENV, LOG_LEVEL: "loud" })).toThrow("LOG_LEVEL must be one of");
  });
});
