import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

vi.mock("./actions/request-reset-action", () => ({ requestResetAction: vi.fn() }));

describe("ForgotPasswordForm when email is switched off", () => {
  it("says it once, and asks for the reset link from an admin", () => {
    const html = renderToStaticMarkup(<ForgotPasswordForm mailOn={false} />);
    expect(html.match(/switched off/g)).toHaveLength(1);
    expect(html).toContain("Ask an admin for your reset link");
    expect(html).not.toContain("<b>Email");
  });

  it("does not mention the switch when email is on", () => {
    const html = renderToStaticMarkup(<ForgotPasswordForm mailOn={true} />);
    expect(html).not.toContain("switched off");
  });
});
