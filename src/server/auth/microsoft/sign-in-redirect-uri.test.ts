import { describe, expect, it } from "vitest";
import { signInRedirectUri } from "./sign-in-redirect-uri";

const headersOf = (host: string) => new Headers({ host });

describe("signInRedirectUri", () => {
  it("uses the request's own host when this install serves it", () => {
    expect(signInRedirectUri(headersOf("staff.firm.example"), { APP_URL: "https://staff.firm.example" })).toBe("https://staff.firm.example/auth/microsoft/callback");
  });

  it("shows the site's https address when the admin is on another address (a LAN one), as saving the switch checks that address", () => {
    expect(signInRedirectUri(headersOf("10.1.1.199:3100"), { APP_URL: "https://staff.firm.example" })).toBe("https://staff.firm.example/auth/microsoft/callback");
  });

  it("is null when the site has no https or localhost address at all", () => {
    expect(signInRedirectUri(headersOf("10.1.1.199:3100"), { APP_URL: "http://10.1.1.199:3100" })).toBeNull();
    expect(signInRedirectUri(headersOf("10.1.1.199:3100"), {})).toBeNull();
  });
});
