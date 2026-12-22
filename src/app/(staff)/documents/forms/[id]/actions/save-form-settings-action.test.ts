import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireCtx: vi.fn(),
  saveFormSettings: vi.fn(),
  revalidateForms: vi.fn(),
}));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/save-form-settings", () => ({ saveFormSettings: mocks.saveFormSettings }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { RenamingUnfinishedError } from "@/server/forms/renaming-unfinished-error";
import { saveFormSettingsAction } from "./save-form-settings-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks.saveFormSettings.mockResolvedValue(null);
});

describe("saveFormSettingsAction", () => {
  it("passes the form and the patch to the service and refreshes the form", async () => {
    const result = await saveFormSettingsAction({ formId: "ZZ-FORM-1", patch: { completion: { successTitle: "Thanks" } } });
    expect(mocks.saveFormSettings).toHaveBeenCalledWith({ userId: "u1", workspaceId: "ws1" }, { formId: "ZZ-FORM-1", patch: { completion: { successTitle: "Thanks" } } });
    expect(mocks.revalidateForms).toHaveBeenCalledWith("ZZ-FORM-1");
    expect(result).toEqual({ ok: true, formId: "ZZ-FORM-1" });
  });

  it("returns the message of a refused save and does not refresh", async () => {
    mocks.saveFormSettings.mockRejectedValue(new Error("Add at least one email address first."));
    const result = await saveFormSettingsAction({ formId: "ZZ-FORM-1", patch: { notifications: { staffEmailEnabled: true } } });
    expect(result).toMatchObject({ ok: false });
    expect(mocks.revalidateForms).not.toHaveBeenCalled();
  });

  it("refreshes the form when the choice was stored but the renaming stopped part way", async () => {
    mocks.saveFormSettings.mockRejectedValue(new RenamingUnfinishedError());
    const result = await saveFormSettingsAction({ formId: "ZZ-FORM-1", patch: { respondent: { nameFieldKeys: ["name"] } } });
    expect(result).toMatchObject({ ok: false, error: "Saved, but not every response was renamed. Save again to finish." });
    expect(mocks.revalidateForms).toHaveBeenCalledWith("ZZ-FORM-1");
  });

  it("returns a failure when there is no signed-in user", async () => {
    mocks.requireCtx.mockRejectedValue(new Error("Sign in again."));
    const result = await saveFormSettingsAction({ formId: "ZZ-FORM-1", patch: { hideLogo: true } });
    expect(result).toMatchObject({ ok: false });
    expect(mocks.saveFormSettings).not.toHaveBeenCalled();
  });
});
