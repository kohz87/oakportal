import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireCtx: vi.fn(),
  reorderFormFields: vi.fn(),
  revalidateForms: vi.fn(),
}));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/reorder-form-fields", () => ({ reorderFormFields: mocks.reorderFormFields }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { reorderFormFieldsAction } from "./reorder-form-fields-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks.reorderFormFields.mockResolvedValue(undefined);
});

describe("reorderFormFieldsAction", () => {
  it("passes the form and the new order to the service and succeeds", async () => {
    const result = await reorderFormFieldsAction({ formId: "form_1", fieldIds: ["b", "a", "c"] });
    expect(mocks.reorderFormFields).toHaveBeenCalledWith({ userId: "u1", workspaceId: "ws1" }, { formId: "form_1", fieldIds: ["b", "a", "c"] });
    expect(result).toEqual({ ok: true, formId: "form_1" });
    expect(mocks.revalidateForms).toHaveBeenCalledWith("form_1");
  });

  it("turns a refused order into a failure the builder can show", async () => {
    mocks.reorderFormFields.mockRejectedValue(new ValidationError("The question list changed. Reload the builder and try again."));
    const result = await reorderFormFieldsAction({ formId: "form_1", fieldIds: ["a"] });
    expect(result).toMatchObject({ ok: false, error: "The question list changed. Reload the builder and try again." });
    expect(mocks.revalidateForms).not.toHaveBeenCalled();
  });
});
