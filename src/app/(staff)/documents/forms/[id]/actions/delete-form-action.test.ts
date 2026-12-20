import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";
import { deleteForm } from "@/server/forms/delete-form";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";
import { deleteFormAction } from "./delete-form-action";

const ctx = { workspaceId: "ws1" };
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ctx) }));
vi.mock("@/server/forms/delete-form", () => ({ deleteForm: vi.fn() }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: vi.fn() }));

function formData(formId: string) {
  const data = new FormData();
  data.set("formId", formId);
  return data;
}

describe("deleteFormAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("moves the form to the bin and says so", async () => {
    vi.mocked(deleteForm).mockResolvedValue(undefined);
    await expect(deleteFormAction(null, formData("f1"))).resolves.toEqual({ ok: true, formId: "f1" });
    expect(deleteForm).toHaveBeenCalledWith(ctx, { formId: "f1" });
    expect(revalidateForms).toHaveBeenCalledWith(null);
  });

  it("returns the message when the form cannot go yet", async () => {
    vi.mocked(deleteForm).mockRejectedValue(new ValidationError("Archive the form first."));
    await expect(deleteFormAction(null, formData("f1"))).resolves.toEqual({ ok: false, error: "Archive the form first.", fieldErrors: {} });
    expect(revalidateForms).not.toHaveBeenCalled();
  });

  it("passes an empty id on, so the service can refuse it", async () => {
    vi.mocked(deleteForm).mockRejectedValue(new ValidationError("Choose a form."));
    await deleteFormAction(null, new FormData());
    expect(deleteForm).toHaveBeenCalledWith(ctx, { formId: "" });
  });
});
