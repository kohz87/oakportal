import { describe, expect, it } from "vitest";
import { extraOrigins } from "./extra-origins";
import { trustedRedirectBase } from "./trusted-redirect-base";

describe("APP_EXTRA_ORIGINS", () => {
  const env = { APP_URL: "http://10.1.1.199:3200", APP_EXTRA_ORIGINS: " http://Portal.Example.com:8443 , https://office.example.net , nonsense, ftp://x.example, http://a.example/path " };

  it("reads plain http(s) origins and skips the rest", () => {
    expect(extraOrigins(env)).toEqual([
      { host: "portal.example.com:8443", protocol: "http:" },
      { host: "office.example.net", protocol: "https:" },
    ]);
  });

  it("keeps a listed host on redirects, with its own scheme", () => {
    expect(trustedRedirectBase("portal.example.com:8443", env)).toBe("http://portal.example.com:8443");
    expect(trustedRedirectBase("office.example.net", env)).toBe("https://office.example.net");
    expect(trustedRedirectBase("10.1.1.199:3200", env)).toBe("http://10.1.1.199:3200");
  });

  it("still sends an unknown host to APP_URL", () => {
    expect(trustedRedirectBase("evil.example", env)).toBe("http://10.1.1.199:3200");
  });
});
