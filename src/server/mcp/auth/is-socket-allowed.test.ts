import { describe, expect, it } from "vitest";
import { isLoopbackAddress } from "./is-loopback-address";
import { isSocketAllowed } from "./is-socket-allowed";

describe("MCP socket check", () => {
  it("accepts loopback addresses", () => {
    expect(isLoopbackAddress("127.0.0.1")).toBe(true);
    expect(isLoopbackAddress("127.12.0.9")).toBe(true);
    expect(isLoopbackAddress("::1")).toBe(true);
    expect(isLoopbackAddress("::ffff:127.0.0.1")).toBe(true);
  });

  it("refuses LAN and public addresses", () => {
    expect(isLoopbackAddress("192.168.1.20")).toBe(false);
    expect(isLoopbackAddress("10.0.0.5")).toBe(false);
    expect(isLoopbackAddress("::ffff:192.168.1.20")).toBe(false);
    expect(isLoopbackAddress("1270.0.0.1")).toBe(false);
  });

  it("fails closed without a socket address unless LAN access is on", () => {
    expect(isSocketAllowed(null, false)).toBe(false);
    expect(isSocketAllowed(null, true)).toBe(true);
    expect(isSocketAllowed("10.0.0.5", false)).toBe(false);
    expect(isSocketAllowed("10.0.0.5", true)).toBe(true);
    expect(isSocketAllowed("127.0.0.1", false)).toBe(true);
  });

  it("refuses /mcp behind a trusted proxy unless LAN access is on", () => {
    expect(isSocketAllowed("127.0.0.1", false, true)).toBe(false);
    expect(isSocketAllowed("127.0.0.1", true, true)).toBe(true);
  });
});
