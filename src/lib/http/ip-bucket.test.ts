import { describe, expect, it } from "vitest";
import { ipBucket } from "./ip-bucket";

describe("ipBucket", () => {
  it("keeps an IPv4 address whole", () => {
    expect(ipBucket("203.0.113.9")).toBe("203.0.113.9");
  });

  it("puts every address of one IPv6 /64 in one bucket", () => {
    const a = ipBucket("2001:db8:aaaa:bbbb:1:2:3:4");
    expect(ipBucket("2001:0db8:aaaa:bbbb:ffff::1")).toBe(a);
    expect(ipBucket("2001:DB8:AAAA:BBBB::")).toBe(a);
    expect(ipBucket("2001:db8:aaaa:cccc::1")).not.toBe(a);
  });

  it("expands :: before taking the first four groups", () => {
    expect(ipBucket("2001:db8::1")).toBe(ipBucket("2001:db8:0:0:5:6:7:8"));
    expect(ipBucket("::1")).toBe("0:0:0:0::/64");
  });

  it("leaves an IPv4-mapped address alone", () => {
    expect(ipBucket("::ffff:203.0.113.9")).toBe("::ffff:203.0.113.9");
  });
});
