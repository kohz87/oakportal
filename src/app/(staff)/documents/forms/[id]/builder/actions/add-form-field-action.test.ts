import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn(), addFormField: vi.fn(), revalidateForms: vi.fn() }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/add-form-field", () => ({ addFormField: mocks.addFormField }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { addFormFieldAction } from "./add-form-field-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks.addFormField.mockResolvedValue(undefined);
});

const post = (extra: Record<string, string>) => {
  const fd = new FormData();
  fd.set("formId", "form_1");
  fd.set("type", "DROPDOWN");
  fd.set("label", "ZZ UX TEST Activity");
  for (const [key, value] of Object.entries(extra)) fd.set(key, value);
  return fd;
};
const sent = () => mocks.addFormField.mock.calls[0]?.[1] as Record<string, unknown>;

describe("addFormFieldAction carries 'a list was meant' to the server", () => {
  it("passes fromList and the chosen list", async () => {
    await addFormFieldAction(null, post({ fromList: "1", presetId: "preset_1" }));
    expect(sent()).toMatchObject({ fromList: true, presetId: "preset_1" });
  });

  it("passes fromList with no list, so the server can refuse it", async () => {
    await addFormFieldAction(null, post({ fromList: "1", presetId: "" }));
    expect(sent()).toMatchObject({ fromList: true });
    expect(sent()).not.toHaveProperty("presetId");
  });

  it("sends neither for a plain question", async () => {
    await addFormFieldAction(null, post({ choices: "A\nB" }));
    expect(sent()).not.toHaveProperty("fromList");
    expect(sent()).not.toHaveProperty("presetId");
  });
});
