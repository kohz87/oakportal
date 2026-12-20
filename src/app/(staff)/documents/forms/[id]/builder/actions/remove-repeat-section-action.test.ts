import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({})) }));
vi.mock("@/server/forms/remove-repeat-section", () => ({ removeRepeatSection: vi.fn(async () => undefined) }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: vi.fn() }));

describe("removeRepeatSectionAction", () => {
  it("removes the section and answers ok with the form id", async () => {
    const { removeRepeatSectionAction } = await import("./remove-repeat-section-action");
    const { removeRepeatSection } = await import("@/server/forms/remove-repeat-section");
    const data = new FormData();
    data.set("formId", "form-1");
    data.set("fieldId", "dirs");
    expect(await removeRepeatSectionAction(null, data)).toEqual({ ok: true, formId: "form-1" });
    expect(removeRepeatSection).toHaveBeenCalledWith(expect.anything(), { formId: "form-1", fieldId: "dirs" });
  });
});
