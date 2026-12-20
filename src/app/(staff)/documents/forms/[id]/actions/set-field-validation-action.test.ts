import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireCtx: vi.fn(),
  setFieldValidation: vi.fn(),
  revalidateForms: vi.fn(),
}));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/set-field-validation", () => ({ setFieldValidation: mocks.setFieldValidation }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { setFieldValidationAction } from "./set-field-validation-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks.setFieldValidation.mockResolvedValue(undefined);
});

describe("setFieldValidationAction", () => {
  it("sends the question and the patch to the service and refreshes the form", async () => {
    const input = { formId: "ZZ-FORM-1", fieldId: "field_1", patch: { uploadFileNameTemplate: "[name] passport" } };
    const result = await setFieldValidationAction(input);
    expect(mocks.setFieldValidation).toHaveBeenCalledWith({ userId: "u1", workspaceId: "ws1" }, input);
    expect(mocks.revalidateForms).toHaveBeenCalledWith("ZZ-FORM-1");
    expect(result).toEqual({ ok: true, formId: "ZZ-FORM-1" });
  });

  it("maps a refused change to a failure and does not refresh", async () => {
    mocks.setFieldValidation.mockRejectedValue(new Error("Only file upload questions take a file name."));
    const result = await setFieldValidationAction({ formId: "ZZ-FORM-1", fieldId: "field_2", patch: { uploadFileNameTemplate: "x" } });
    expect(result).toMatchObject({ ok: false });
    expect(mocks.revalidateForms).not.toHaveBeenCalled();
  });
});
