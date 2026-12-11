import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import LoginPage from "./page";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/mail/read-sign-in-mail-on", () => ({ readSignInMailOn: async () => false }));
vi.mock("@/server/auth/microsoft/microsoft-sign-in-available", () => ({ microsoftSignInAvailable: async () => false }));
vi.mock("./LoginForm", () => ({ LoginForm: () => null }));

describe("login page when email is switched off", () => {
  it("says email is switched off here, not 'not switched on'", async () => {
    const html = renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Email is switched off here");
    expect(html).not.toContain("not switched on");
  });
});
