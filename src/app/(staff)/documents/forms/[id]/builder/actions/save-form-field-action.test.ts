import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireCtx: vi.fn(),
  saveFormField: vi.fn(),
  revalidateForms: vi.fn(),
}));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/save-form-field", () => ({ saveFormField: mocks.saveFormField }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { saveFormFieldAction } from "./save-form-field-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks.saveFormField.mockResolvedValue(undefined);
});

// The question panel's fields for an existing question, as the browser posts them.
const post = (extra: Record<string, string>) => {
  const fd = new FormData();
  fd.set("formId", "form_1");
  fd.set("fieldId", "field_1");
  fd.set("label", "Dormant details");
  fd.set("originalMapTo", "");
  fd.set("originalPresetId", "");
  for (const [key, value] of Object.entries(extra)) fd.set(key, value);
  return fd;
};

const sentCondition = () => {
  const input = mocks.saveFormField.mock.calls[0]?.[1] as Record<string, unknown>;
  return input;
};

describe("saveFormFieldAction sends a condition only when the builder changed it", () => {
  it("leaves an imported condition alone when the person did not change it", async () => {
    await saveFormFieldAction(null, post({ conditionFieldKey: "", originalConditionFieldKey: "", originalConditionEquals: "" }));
    expect(sentCondition()).not.toHaveProperty("condition");
  });

  it("leaves a supported condition alone when it is unchanged", async () => {
    await saveFormFieldAction(null, post({ conditionFieldKey: "company_status", conditionEquals: "Dormant", originalConditionFieldKey: "company_status", originalConditionEquals: "Dormant" }));
    expect(sentCondition()).not.toHaveProperty("condition");
  });

  it("sends the new answer when the equals value changed", async () => {
    await saveFormFieldAction(null, post({ conditionFieldKey: "company_status", conditionEquals: "Active", originalConditionFieldKey: "company_status", originalConditionEquals: "Dormant" }));
    expect(sentCondition()).toMatchObject({ condition: { fieldKey: "company_status", equals: "Active" } });
  });

  it("clears the condition when the person chose Always shown", async () => {
    await saveFormFieldAction(null, post({ conditionFieldKey: "", conditionEquals: "", originalConditionFieldKey: "company_status", originalConditionEquals: "Dormant" }));
    expect(sentCondition()).toMatchObject({ condition: null });
  });

  it("sends a condition the person newly chose", async () => {
    await saveFormFieldAction(null, post({ conditionFieldKey: "company_status", conditionEquals: "Dormant", originalConditionFieldKey: "", originalConditionEquals: "" }));
    expect(sentCondition()).toMatchObject({ condition: { fieldKey: "company_status", equals: "Dormant" } });
  });

  it("says the person chose to replace an imported rule", async () => {
    await saveFormFieldAction(null, post({ replaceRule: "1", conditionFieldKey: "company_status", conditionEquals: "Dormant", originalConditionFieldKey: "", originalConditionEquals: "" }));
    expect(sentCondition()).toMatchObject({ replaceRule: true, condition: { fieldKey: "company_status", equals: "Dormant" } });
  });

  it("keeps the imported rule when Replace was opened but nothing was chosen", async () => {
    await saveFormFieldAction(null, post({ replaceRule: "1", conditionFieldKey: "", originalConditionFieldKey: "", originalConditionEquals: "" }));
    expect(sentCondition()).not.toHaveProperty("condition");
  });

  it("sends no condition at all when the panel did not post one", async () => {
    await saveFormFieldAction(null, post({}));
    expect(sentCondition()).not.toHaveProperty("condition");
  });
});
