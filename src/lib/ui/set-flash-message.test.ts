import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ set: vi.fn(), cookies: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));

import { setFlashMessage } from "./set-flash-message";

describe("setFlashMessage", () => {
  beforeEach(() => {
    mocks.set.mockReset();
    mocks.cookies.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("leaves a short-lived, page-readable cookie holding the code", async () => {
    mocks.cookies.mockResolvedValue({ set: mocks.set });
    await setFlashMessage("company-saved");
    expect(mocks.set).toHaveBeenCalledWith("op_flash", "company-saved", expect.objectContaining({ path: "/", maxAge: 60, httpOnly: false, secure: false }));
  });
  it("is secure in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mocks.cookies.mockResolvedValue({ set: mocks.set });
    await setFlashMessage("company-saved");
    expect(mocks.set).toHaveBeenCalledWith("op_flash", "company-saved", expect.objectContaining({ secure: true }));
  });
  it("never fails the save when there is no request to attach it to", async () => {
    mocks.cookies.mockRejectedValue(new Error("cookies was called outside a request scope"));
    await expect(setFlashMessage("company-saved")).resolves.toBeUndefined();
  });
});
