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
    expect(mocks.set).toHaveBeenCalledWith("op_flash", "company-saved", expect.objectContaining({ path: "/", maxAge: 60, httpOnly: false }));
  });
  it("is secure when the app is served over https", async () => {
    vi.stubEnv("COOKIE_SECURE", "");
    vi.stubEnv("APP_URL", "https://portal.example.test");
    mocks.cookies.mockResolvedValue({ set: mocks.set });
    await setFlashMessage("company-saved");
    expect(mocks.set).toHaveBeenCalledWith("op_flash", "company-saved", expect.objectContaining({ secure: true }));
  });
  it("is not secure over plain http, even in production, so the browser keeps it", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("COOKIE_SECURE", "");
    vi.stubEnv("APP_URL", "http://10.1.1.199:3200");
    mocks.cookies.mockResolvedValue({ set: mocks.set });
    await setFlashMessage("company-saved");
    expect(mocks.set).toHaveBeenCalledWith("op_flash", "company-saved", expect.objectContaining({ secure: false }));
  });
  it("never fails the save when there is no request to attach it to", async () => {
    mocks.cookies.mockRejectedValue(new Error("cookies was called outside a request scope"));
    await expect(setFlashMessage("company-saved")).resolves.toBeUndefined();
  });
});
