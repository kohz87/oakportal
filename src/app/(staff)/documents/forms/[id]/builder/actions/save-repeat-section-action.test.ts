import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({})) }));
vi.mock("@/server/forms/save-repeat-section", () => ({ saveRepeatSection: vi.fn(async () => undefined) }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: vi.fn() }));

// A blank most-entries or total box reads as null; a number box is read as a number.
describe("saveRepeatSectionAction", () => {
  it("reads blank max and total as null and numbers as numbers", async () => {
    const { saveRepeatSectionAction } = await import("./save-repeat-section-action");
    const { saveRepeatSection } = await import("@/server/forms/save-repeat-section");
    const data = new FormData();
    for (const [key, value] of Object.entries({ formId: "form-1", fieldId: "dirs", title: "Directors", minItems: "2", maxItems: "", totalFieldKey: "shares", totalTarget: "100" })) data.set(key, value);
    expect(await saveRepeatSectionAction(null, data)).toEqual({ ok: true, formId: "form-1" });
    expect(saveRepeatSection).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ minItems: 2, maxItems: null, totalTarget: 100, totalFieldKey: "shares" }));
  });

  it("maps a refused save to an error state", async () => {
    const { saveRepeatSection } = await import("@/server/forms/save-repeat-section");
    const { ValidationError } = await import("@/lib/errors");
    vi.mocked(saveRepeatSection).mockRejectedValueOnce(new ValidationError("The most cannot be less than the fewest.", { maxItems: ["The most cannot be less than the fewest."] }));
    const { saveRepeatSectionAction } = await import("./save-repeat-section-action");
    const result = await saveRepeatSectionAction(null, new FormData());
    expect(result).toMatchObject({ ok: false });
  });
});
