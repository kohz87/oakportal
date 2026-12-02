import { describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/server/auth/request-password-reset", () => ({ requestPasswordReset: vi.fn() }));
vi.mock("@/lib/log/logger", () => ({ logger: { error: vi.fn() } }));

import { requestResetAction } from "./request-reset-action";

function form(email: string): FormData {
  const data = new FormData();
  data.set("email", email);
  return data;
}

describe("requestResetAction", () => {
  it("keys a badly spelled address to the email box", async () => {
    const state = await requestResetAction({}, form("nope"));
    expect(state.fieldErrors?.email).toEqual(["Enter a full email address, such as name@yourfirm.com."]);
    expect(state.error).toBeUndefined();
  });
  it("says sent for a well-formed address", async () => {
    expect(await requestResetAction({}, form("a@b.example"))).toEqual({ sent: true });
  });
});
