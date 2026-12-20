/* eslint-disable react-hooks/rules-of-hooks -- the hook is called as a plain function over mocked state slots */
import { beforeEach, describe, expect, it, vi } from "vitest";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ saveFormSettingsAction: vi.fn(), toast: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("@/components/ui", () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock("../../actions/save-form-settings-action", () => ({ saveFormSettingsAction: mocks.saveFormSettingsAction }));

import { useSettingsSave } from "./use-settings-save";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
// Reads the hook's state as the card would see it after the save has run.
const read = () => {
  slots.next = 0;
  return useSettingsSave("ZZ-FORM-1", "completion");
};

beforeEach(() => {
  slots.values.length = 0;
  vi.clearAllMocks();
});

describe("useSettingsSave", () => {
  it("saves the patch to the form and shows a saved toast on success", async () => {
    mocks.saveFormSettingsAction.mockResolvedValue({ ok: true, formId: "ZZ-FORM-1" });
    read().save({ completion: { successTitle: "Thanks" } });
    await flush();
    expect(mocks.saveFormSettingsAction).toHaveBeenCalledWith({ formId: "ZZ-FORM-1", patch: { completion: { successTitle: "Thanks" } } });
    expect(mocks.toast).toHaveBeenCalledWith("Saved", { key: "completion" });
    expect(read()).toMatchObject({ pending: false, error: null });
  });

  it("clears an earlier error when a later save works", async () => {
    mocks.saveFormSettingsAction.mockResolvedValueOnce({ ok: false, error: "Refused.", fieldErrors: {} }).mockResolvedValueOnce({ ok: true, formId: "ZZ-FORM-1" });
    read().save({ hideLogo: true });
    await flush();
    expect(read().error).toBe("Refused.");
    read().save({ hideLogo: false });
    await flush();
    expect(read().error).toBeNull();
  });

  it("sets the error from a failed save and does not toast", async () => {
    mocks.saveFormSettingsAction.mockResolvedValue({ ok: false, error: "Use a shorter title.", fieldErrors: {} });
    read().save({ completion: { successTitle: "x" } });
    await flush();
    expect(read()).toMatchObject({ pending: false, error: "Use a shorter title." });
    expect(mocks.toast).not.toHaveBeenCalled();
  });

  it("runs onFail when the save is refused, and when the network fails, but not when it works", async () => {
    const onFail = vi.fn();
    mocks.saveFormSettingsAction.mockResolvedValueOnce({ ok: false, error: "Refused.", fieldErrors: {} });
    read().save({ hideLogo: true }, onFail);
    await flush();
    expect(onFail).toHaveBeenCalledTimes(1);
    mocks.saveFormSettingsAction.mockRejectedValueOnce(new Error("offline"));
    read().save({ hideLogo: true }, onFail);
    await flush();
    expect(onFail).toHaveBeenCalledTimes(2);
    expect(read().error).toContain("connection");
    mocks.saveFormSettingsAction.mockResolvedValueOnce({ ok: true, formId: "ZZ-FORM-1" });
    read().save({ hideLogo: true }, onFail);
    await flush();
    expect(onFail).toHaveBeenCalledTimes(2);
  });
});
