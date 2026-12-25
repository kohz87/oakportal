import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireCtx: vi.fn(),
  saveFormField: vi.fn(),
  revalidateForms: vi.fn(),
}));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/save-form-field", () => ({ saveFormField: mocks.saveFormField }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { ConflictError, ValidationError } from "@/lib/errors";
import { saveFormFieldAction } from "./save-form-field-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks.saveFormField.mockResolvedValue({ note: null });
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

const sent = () => mocks.saveFormField.mock.calls[0]?.[1] as Record<string, unknown>;

describe("saveFormFieldAction sends the rule and the setup only when the person changed them", () => {
  it("sends no rule when the Conditions tab posted none, so a stored rule is kept", async () => {
    await saveFormFieldAction(null, post({}));
    expect(sent()).not.toHaveProperty("condition");
  });

  it("sends the rule the Conditions tab posted", async () => {
    const rule = { logic: "or", rules: [{ fieldKey: "company_status", operator: "is_empty" }] };
    await saveFormFieldAction(null, post({ conditionJson: JSON.stringify(rule) }));
    expect(sent()).toMatchObject({ condition: rule });
  });

  it("clears the rule when the editor posted null", async () => {
    await saveFormFieldAction(null, post({ conditionJson: "null" }));
    expect(sent()).toMatchObject({ condition: null });
  });

  it("sends the setup patch when one was posted, and none otherwise", async () => {
    await saveFormFieldAction(null, post({ setupPatch: JSON.stringify({ subtext: "A hint" }) }));
    expect(sent()).toMatchObject({ setupPatch: { subtext: "A hint" } });
    vi.clearAllMocks();
    await saveFormFieldAction(null, post({}));
    expect(sent()).not.toHaveProperty("setupPatch");
  });

  it("sends no label when the panel showed no label box, so an information block keeps its label", async () => {
    const fd = post({});
    fd.delete("label");
    await saveFormFieldAction(null, fd);
    expect(sent()).not.toHaveProperty("label");
  });
});

describe("saveFormFieldAction layout", () => {
  it("sends neither layout field when the panel did not post them (an older post)", async () => {
    await saveFormFieldAction(null, post({}));
    expect(sent()).not.toHaveProperty("layoutWidth");
    expect(sent()).not.toHaveProperty("layoutBreakBefore");
  });

  it("sends the width and a new row that is on", async () => {
    await saveFormFieldAction(null, post({ layoutWidth: "50", layoutPosted: "1", layoutBreakBefore: "on" }));
    expect(sent()).toMatchObject({ layoutWidth: 50, layoutBreakBefore: true });
  });

  it("an unticked new row is off only when the panel marked its layout as posted", async () => {
    await saveFormFieldAction(null, post({ layoutWidth: "33", layoutPosted: "1" }));
    expect(sent()).toMatchObject({ layoutWidth: 33, layoutBreakBefore: false });
  });
});

describe("saveFormFieldAction when two people edit one question", () => {
  it("sends the version the panel was opened with, and an empty one when the post has none", async () => {
    await saveFormFieldAction(null, post({ seenVersion: "v1" }));
    expect(sent()).toMatchObject({ seenVersion: "v1" });
    vi.clearAllMocks();
    await saveFormFieldAction(null, post({}));
    expect(sent()).toMatchObject({ seenVersion: "" });
  });

  it("does not draw the page again after a refusal for someone else's change, so what was typed stays", async () => {
    mocks.saveFormField.mockRejectedValue(new ConflictError("This question was changed by someone else. Reload the page and edit again."));
    expect(await saveFormFieldAction(null, post({ seenVersion: "v1" }))).toMatchObject({ ok: false, error: expect.stringContaining("changed by someone else") });
    expect(mocks.revalidateForms).not.toHaveBeenCalled();
    mocks.saveFormField.mockRejectedValue(new ValidationError("No"));
    await saveFormFieldAction(null, post({ seenVersion: "v1" }));
    expect(mocks.revalidateForms).toHaveBeenCalledOnce();
  });

  it("hands on what the save says about answers under the old wording", async () => {
    mocks.saveFormField.mockResolvedValue({ note: "2 answers were given under the old wording. They keep it." });
    expect(await saveFormFieldAction(null, post({}))).toMatchObject({ ok: true, note: "2 answers were given under the old wording. They keep it." });
  });
});
