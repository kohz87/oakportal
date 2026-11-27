import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireCtx: vi.fn(),
  createForm: vi.fn(),
  revalidateForms: vi.fn(),
}));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/create-form", () => ({ createForm: mocks.createForm }));
vi.mock("../_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { createFormAction } from "./create-form-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
});

describe("createFormAction (the New form dialog)", () => {
  it("creates the form with the trimmed name and returns its id", async () => {
    mocks.createForm.mockResolvedValue({ id: "form_1" });
    const result = await createFormAction({ title: "  Kopi Lane onboarding  " });
    expect(result).toEqual({ ok: true, formId: "form_1" });
    expect(mocks.createForm).toHaveBeenCalledWith(expect.anything(), { title: "Kopi Lane onboarding", tags: [] });
    expect(mocks.revalidateForms).toHaveBeenCalledWith("form_1");
  });

  it("returns the validation message for a blank name and revalidates nothing", async () => {
    mocks.createForm.mockRejectedValue(new ValidationError("Give the form a name.", { title: ["Give the form a name."] }));
    const result = await createFormAction({ title: "   " });
    expect(result).toMatchObject({ ok: false, error: "Give the form a name." });
    expect(mocks.revalidateForms).not.toHaveBeenCalled();
  });
});
