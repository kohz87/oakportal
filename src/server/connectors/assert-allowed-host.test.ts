import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { resolveAllowedHost } from "./assert-allowed-host";
import { classifyAddress } from "./classify-address";

// Only IP literals here, so no DNS lookup is made.
const http = { kind: "http" as const, port: 443 };
const smtp = (port: number) => ({ kind: "smtp" as const, port });

const env = process.env as Record<string, string | undefined>;
let savedEnv: string | undefined;
beforeEach(() => {
  savedEnv = env.NODE_ENV;
});
afterEach(() => {
  env.NODE_ENV = savedEnv;
});

describe("resolveAllowedHost in production", () => {
  beforeEach(() => {
    env.NODE_ENV = "production";
  });

  it("returns a public address for an HTTP API", async () => {
    await expect(resolveAllowedHost("93.184.216.34", http)).resolves.toBe("93.184.216.34");
  });

  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.9",
    "172.31.255.1",
    "192.168.1.20",
    "169.254.169.254",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:93.184.216.34",
    "ff02::1",
    "::",
  ])("refuses %s for HTTP", async (address) => {
    await expect(resolveAllowedHost(address, http)).rejects.toThrow(ValidationError);
  });

  it("refuses a bracketed IPv6 loopback for HTTP", async () => {
    await expect(resolveAllowedHost("[::1]", http)).rejects.toThrow(ValidationError);
  });

  it("refuses link-local, even for SMTP", async () => {
    await expect(resolveAllowedHost("169.254.10.10", smtp(587))).rejects.toThrow(ValidationError);
  });

  it("allows a LAN or loopback SMTP relay on the relay ports only", async () => {
    await expect(resolveAllowedHost("192.168.1.20", smtp(25))).resolves.toBe("192.168.1.20");
    await expect(resolveAllowedHost("127.0.0.1", smtp(2525))).resolves.toBe("127.0.0.1");
  });

  it("refuses an SMTP port outside the relay ports", async () => {
    await expect(resolveAllowedHost("93.184.216.34", smtp(8080))).rejects.toMatchObject({
      fieldErrors: { port: expect.any(Array) },
    });
  });

  it("refuses an empty host", async () => {
    await expect(resolveAllowedHost("  ", http)).rejects.toThrow(ValidationError);
  });
});

describe("resolveAllowedHost outside production", () => {
  beforeEach(() => {
    env.NODE_ENV = "development";
  });

  it("allows loopback for HTTP", async () => {
    await expect(resolveAllowedHost("127.0.0.1", { kind: "http", port: 8080 })).resolves.toBe("127.0.0.1");
  });

  it("still refuses private and link-local for HTTP", async () => {
    await expect(resolveAllowedHost("10.0.0.5", http)).rejects.toThrow(ValidationError);
    await expect(resolveAllowedHost("169.254.1.1", http)).rejects.toThrow(ValidationError);
  });
});

describe("classifyAddress", () => {
  it("classifies IPv4 ranges", () => {
    expect(classifyAddress("8.8.8.8")).toEqual({ kind: "public", mapped: false });
    expect(classifyAddress("172.32.0.1").kind).toBe("public");
    expect(classifyAddress("239.1.1.1").kind).toBe("multicast");
    expect(classifyAddress("255.255.255.255").kind).toBe("reserved");
  });

  it("marks IPv4 inside IPv6 as mapped and classifies the embedded address", () => {
    expect(classifyAddress("::ffff:10.0.0.1")).toEqual({ kind: "private", mapped: true });
    expect(classifyAddress("::ffff:8.8.4.4")).toEqual({ kind: "public", mapped: true });
  });

  it("classifies IPv6 ranges", () => {
    expect(classifyAddress("2606:4700::1111").kind).toBe("public");
    expect(classifyAddress("fe80::abcd").kind).toBe("link-local");
  });
});
