import { describe, expect, it } from "vitest";
import { signSocketIp } from "./sign-socket-ip";
import { trustedSocketIp } from "./trusted-socket-ip";

const SECRET = "test-only-secret-0123456789abcdef0123";

function headers(ip: string | null, sig: string | null): Headers {
  const h = new Headers();
  if (ip) h.set("x-oak-socket-ip", ip);
  if (sig) h.set("x-oak-socket-sig", sig);
  return h;
}

describe("trustedSocketIp", () => {
  it("returns the address only with a valid signature", () => {
    expect(trustedSocketIp(headers("127.0.0.1", signSocketIp("127.0.0.1", SECRET)), SECRET)).toBe("127.0.0.1");
  });

  it("returns null when the signature is missing, wrong, for another address, or the secret is unset", () => {
    expect(trustedSocketIp(headers("127.0.0.1", null), SECRET)).toBeNull();
    expect(trustedSocketIp(headers("127.0.0.1", "abc"), SECRET)).toBeNull();
    expect(trustedSocketIp(headers("127.0.0.1", signSocketIp("10.0.0.5", SECRET)), SECRET)).toBeNull();
    expect(trustedSocketIp(headers("127.0.0.1", signSocketIp("127.0.0.1", SECRET)), undefined)).toBeNull();
  });
});
