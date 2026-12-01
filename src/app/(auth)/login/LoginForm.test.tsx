import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// A wrong password: the action answers with an error, and the form (which React resets) still holds the typed email.
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useActionState: () => [{ error: "Email or password is incorrect." }, () => undefined, false],
    useState: () => ["mei@kopilane.sg", () => undefined],
  };
});
vi.mock("./actions/sign-in-action", () => ({ signInAction: () => undefined }));
vi.mock("next/link", () => ({ default: ({ children }: { children: unknown }) => children }));

import { LoginForm } from "./LoginForm";

describe("LoginForm", () => {
  it("keeps the email after a wrong password, shows the error, and never fills the password", () => {
    const html = renderToStaticMarkup(<LoginForm next="/" />);
    expect(html).toContain('value="mei@kopilane.sg"');
    expect(html).toContain("Email or password is incorrect.");
    expect(html).toMatch(/name="password"/);
    expect(html).not.toMatch(/name="password"[^>]*value=/);
    expect(html).not.toMatch(/value="[^"]*"[^>]*name="password"/);
  });
});
