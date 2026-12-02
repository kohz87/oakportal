import { describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";

const reset = vi.hoisted(() => ({ resetPassword: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/http/client-ip", () => ({ clientIp: () => "127.0.0.1" }));
vi.mock("@/server/auth/reset-password", () => reset);

import { resetPasswordAction } from "./reset-password-action";

function form(password: string, confirm: string): FormData {
  const data = new FormData();
  data.set("token", "t");
  data.set("password", password);
  data.set("confirm", confirm);
  return data;
}

describe("resetPasswordAction", () => {
  it("keys a mismatch to the repeat box", async () => {
    const state = await resetPasswordAction({}, form("a", "b"));
    expect(state).toEqual({ fieldErrors: { confirm: ["The two passwords do not match."] } });
  });
  it("keys a password-rule refusal to the password box", async () => {
    reset.resetPassword.mockRejectedValueOnce(new ValidationError("Bad", { password: ["At least 12 characters."] }));
    expect(await resetPasswordAction({}, form("a", "a"))).toEqual({ fieldErrors: { password: ["At least 12 characters."] } });
  });
  it("makes an expired link the line for the whole form, not a password message", async () => {
    reset.resetPassword.mockRejectedValueOnce(new ValidationError("This link has expired."));
    expect(await resetPasswordAction({}, form("a", "a"))).toEqual({ error: "This link has expired." });
  });
});
