import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn(), renameOptionPreset: vi.fn(), revalidateForms: vi.fn() }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/rename-option-preset", () => ({ renameOptionPreset: mocks.renameOptionPreset }));
vi.mock("../_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { renameOptionPresetAction } from "./rename-option-preset-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks["renameOptionPreset"].mockResolvedValue({ id: "list_1" });
});

describe("renameOptionPresetAction", () => {
  it("calls the service with the id and the new name", async () => {
    await renameOptionPresetAction({ presetId: "list_1", name: "Made up new" });
    expect(mocks.renameOptionPreset).toHaveBeenCalledWith(expect.anything(), { presetId: "list_1", name: "Made up new" });
  });

  it("maps a refusal to a message", async () => {
    mocks.renameOptionPreset.mockRejectedValue(new PermissionError("Built-in lists cannot be renamed."));
    expect(await renameOptionPresetAction({ presetId: "list_1", name: "X" })).toMatchObject({
      ok: false,
      error: "Built-in lists cannot be renamed.",
    });
  });

  it("revalidates the forms pages", async () => {
    await renameOptionPresetAction({ presetId: "list_1", name: "Made up" });
    expect(mocks.revalidateForms).toHaveBeenCalledWith(null);
  });
});
