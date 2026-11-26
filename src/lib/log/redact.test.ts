import { describe, expect, it } from "vitest";
import { isSensitiveKey, redactValue } from "./redact";

describe("isSensitiveKey", () => {
  it("flags password, secret, token, pass and key names", () => {
    for (const name of ["password", "passwordHash", "clientSecret", "accessToken", "pass", "key", "apiKey"]) {
      expect(isSensitiveKey(name)).toBe(true);
    }
  });

  it("leaves ordinary names alone", () => {
    for (const name of ["name", "workspaceId", "status", "company"]) {
      expect(isSensitiveKey(name)).toBe(false);
    }
  });
});

describe("redactValue", () => {
  it("replaces sensitive values at any depth", () => {
    const out = redactValue({
      company: "Kopi Lane Holdings",
      password: "hunter2",
      smtp: { pass: "mailbox-pass", apiKey: "sk-test", token: "tok" },
      rows: [{ secret: "s" }],
    });
    expect(out).toEqual({
      company: "Kopi Lane Holdings",
      password: "[REDACTED]",
      smtp: { pass: "[REDACTED]", apiKey: "[REDACTED]", token: "[REDACTED]" },
      rows: [{ secret: "[REDACTED]" }],
    });
  });

  it("turns errors into name and message", () => {
    expect(redactValue(new RangeError("out of range"))).toEqual({ name: "RangeError", message: "out of range" });
  });
});
