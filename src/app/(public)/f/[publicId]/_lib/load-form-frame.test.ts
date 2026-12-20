import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ hasLogo: vi.fn(), firm: vi.fn() }));
vi.mock("@/server/forms/public/has-public-form-logo", () => ({ hasPublicFormLogo: h.hasLogo }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: h.firm }));

import { loadFormFrame } from "./load-form-frame";

const ctx = {} as never;

beforeEach(() => {
  h.hasLogo.mockReset().mockResolvedValue(true);
  h.firm.mockReset().mockResolvedValue({ name: "Kopi Lane", address: null, uen: null });
});

describe("loadFormFrame", () => {
  it("uses the firm's logo when the workspace has one and the form shows it", async () => {
    expect(await loadFormFrame(ctx, "w1", { hideLogo: false, hideFooter: false })).toEqual({ logo: "firm", showFooter: true, firmName: "Kopi Lane" });
  });

  it("uses the Oakportal mark when the workspace has no logo", async () => {
    h.hasLogo.mockResolvedValue(false);
    expect((await loadFormFrame(ctx, "w1", { hideLogo: false, hideFooter: false })).logo).toBe("product");
  });

  it("shows no logo when the form hides it, without looking for one", async () => {
    expect((await loadFormFrame(ctx, "w1", { hideLogo: true, hideFooter: false })).logo).toBe("none");
    expect(h.hasLogo).not.toHaveBeenCalled();
  });

  it("hides the footer when the form asks", async () => {
    expect((await loadFormFrame(ctx, "w1", { hideLogo: false, hideFooter: true })).showFooter).toBe(false);
  });
});
