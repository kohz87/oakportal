import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";
import { duplicateForm } from "@/server/forms/duplicate-form";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";
import { duplicateFormAction } from "./duplicate-form-action";

const ctx = { workspaceId: "ws1" };
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ctx) }));
vi.mock("@/server/forms/duplicate-form", () => ({ duplicateForm: vi.fn() }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: vi.fn() }));

describe("duplicateFormAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("copies the form and returns the copy's id", async () => {
    vi.mocked(duplicateForm).mockResolvedValue({ id: "copy1" } as never);
    await expect(duplicateFormAction({ formId: "f1" })).resolves.toEqual({ ok: true, formId: "copy1" });
    expect(duplicateForm).toHaveBeenCalledWith(ctx, { formId: "f1" });
    expect(revalidateForms).toHaveBeenCalledWith("copy1");
  });

  it("returns the message of a refused copy", async () => {
    vi.mocked(duplicateForm).mockRejectedValue(new ValidationError("You cannot copy this form right now."));
    await expect(duplicateFormAction({ formId: "f1" })).resolves.toEqual({ ok: false, error: "You cannot copy this form right now." });
    expect(revalidateForms).not.toHaveBeenCalled();
  });
});
