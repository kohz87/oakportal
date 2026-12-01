import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// A wrong password: the action answers with an error, and the form (which React resets) still holds the typed email.
// Any other state (the blanks found before sending, the edited-since marker) starts from its first value.
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useActionState: () => [{ error: "Email or password is incorrect." }, () => undefined, false],
    useState: (first: unknown) => [typeof first === "string" ? "mei@kopilane.sg" : first, () => undefined],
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
  it("turns the browser's own pop-ups off, so blanks are named in the page", () => {
    expect(renderToStaticMarkup(<LoginForm next="/" />)).toContain("noValidate");
  });
  it("says to ask an admin on the reset link when email is off", () => {
    expect(renderToStaticMarkup(<LoginForm next="/" mailOn />)).toContain(">Forgot password?<");
    expect(renderToStaticMarkup(<LoginForm next="/" mailOn={false} />)).toContain("Forgot password? Ask an admin");
  });
});
