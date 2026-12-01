import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ctl = vi.hoisted(() => ({
  state: { error: "Your current password is incorrect.", fieldErrors: { currentPassword: "Your current password is incorrect." } } as { error?: string; fieldErrors?: Record<string, string> },
  edited: [] as string[],
  call: 0,
}));

// useActionState hands back the last answer; useState is read in order: the new password, the repeat, then the boxes edited since the answer.
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useActionState: () => [ctl.state, () => undefined, false],
    useState: (initial: unknown) => {
      const index = ctl.call++ % 3;
      if (index === 2) return [{ state: ctl.state, boxes: ctl.edited }, () => undefined];
      return [initial, () => undefined];
    },
  };
});
vi.mock("next/link", () => ({ default: (props: { children?: unknown }) => props.children }));
vi.mock("./actions/change-password-action", () => ({ changePasswordAction: vi.fn() }));

import { ChangePasswordForm } from "./ChangePasswordForm";

describe("ChangePasswordForm errors", () => {
  beforeEach(() => {
    ctl.call = 0;
    ctl.edited = [];
  });

  it("shows the message under its own box, and no separate summary", () => {
    const html = renderToStaticMarkup(<ChangePasswordForm required={false} />);
    expect(html.match(/Your current password is incorrect\./g)).toHaveLength(1);
    expect(html).toContain('role="alert"');
  });

  it("clears the message once its box is edited, and does not bring the summary back", () => {
    ctl.edited = ["currentPassword"];
    const html = renderToStaticMarkup(<ChangePasswordForm required={false} />);
    expect(html).not.toContain("Your current password is incorrect.");
  });

  it("shows the summary for an error that belongs to no box", () => {
    ctl.state = { error: "Something went wrong." };
    const html = renderToStaticMarkup(<ChangePasswordForm required={false} />);
    expect(html).toContain("Something went wrong.");
  });
});
