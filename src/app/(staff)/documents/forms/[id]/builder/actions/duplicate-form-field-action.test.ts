import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireCtx: vi.fn(),
  duplicateFormField: vi.fn(),
  revalidateForms: vi.fn(),
}));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/duplicate-form-field", () => ({ duplicateFormField: mocks.duplicateFormField }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { duplicateFormFieldAction } from "./duplicate-form-field-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks.duplicateFormField.mockResolvedValue({ id: "field_2" });
});

describe("duplicateFormFieldAction", () => {
  it("copies the question through the service and succeeds", async () => {
    const result = await duplicateFormFieldAction({ formId: "form_1", fieldId: "field_1" });
    expect(mocks.duplicateFormField).toHaveBeenCalledWith({ userId: "u1", workspaceId: "ws1" }, { formId: "form_1", fieldId: "field_1" });
    expect(result).toEqual({ ok: true, formId: "form_1" });
    expect(mocks.revalidateForms).toHaveBeenCalledWith("form_1");
  });

  it("turns a refused copy (a repeat marker) into a failure the builder can show", async () => {
    mocks.duplicateFormField.mockRejectedValue(new ValidationError("Copying a whole repeating section is not available yet."));
    const result = await duplicateFormFieldAction({ formId: "form_1", fieldId: "field_1" });
    expect(result).toMatchObject({ ok: false, error: "Copying a whole repeating section is not available yet." });
  });
});
