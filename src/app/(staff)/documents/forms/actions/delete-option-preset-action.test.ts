import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn(), deleteOptionPreset: vi.fn(), revalidateForms: vi.fn() }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/delete-option-preset", () => ({ deleteOptionPreset: mocks.deleteOptionPreset }));
vi.mock("../_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { deleteOptionPresetAction } from "./delete-option-preset-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks["deleteOptionPreset"].mockResolvedValue({ id: "list_1" });
});

describe("deleteOptionPresetAction", () => {
  it("calls the service with the id", async () => {
    await deleteOptionPresetAction({ presetId: "list_1" });
    expect(mocks.deleteOptionPreset).toHaveBeenCalledWith(expect.anything(), { presetId: "list_1" });
  });

  it("maps a conflict to a message", async () => {
    mocks.deleteOptionPreset.mockRejectedValue(new ConflictError("This list is used by 3 questions."));
    expect(await deleteOptionPresetAction({ presetId: "list_1" })).toMatchObject({ ok: false, error: "This list is used by 3 questions." });
  });

  it("revalidates the forms pages", async () => {
    await deleteOptionPresetAction({ presetId: "list_1" });
    expect(mocks.revalidateForms).toHaveBeenCalledWith(null);
  });
});
