import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { sameHostRedirect } from "./same-host-redirect";

const req = (host?: string) => new NextRequest("http://localhost:3100/companies", host ? { headers: { host } } : undefined);

describe("sameHostRedirect", () => {
  it("keeps a LAN visitor on the address they used", () => {
    const response = sameHostRedirect(req("10.1.1.199:3100"), "/login?next=%2Fcompanies");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://10.1.1.199:3100/login?next=%2Fcompanies");
  });

  it("can answer 303", () => {
    expect(sameHostRedirect(req("10.1.1.199:3100"), "/companies", 303).status).toBe(303);
  });

  it("ignores a Host header that is not a plain host[:port]", () => {
    const response = sameHostRedirect(req("evil.example/x@y"), "/login");
    expect(response.headers.get("location")).toBe("http://localhost:3100/login");
  });
});
