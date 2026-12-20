import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn(), createOptionPreset: vi.fn(), revalidateForms: vi.fn() }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/create-option-preset", () => ({ createOptionPreset: mocks.createOptionPreset }));
vi.mock("../_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { createOptionPresetAction } from "./create-option-preset-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks.createOptionPreset.mockResolvedValue({ id: "list_1" });
});

describe("createOptionPresetAction", () => {
  it("calls the service with the CSV text", async () => {
    const form = new FormData();
    form.set("name", "Made up list");
    form.set("csv", "label\nOne");
    expect(await createOptionPresetAction(form)).toEqual({ ok: true });
    expect(mocks.createOptionPreset).toHaveBeenCalledWith(expect.anything(), { name: "Made up list", csv: "label\nOne" });
  });

  it("reads the uploaded file", async () => {
    const form = new FormData();
    form.set("name", "Made up file");
    form.set("file", new File(["label\nFrom file"], "list.csv", { type: "text/csv" }));
    await createOptionPresetAction(form);
    expect(mocks.createOptionPreset).toHaveBeenCalledWith(expect.anything(), { name: "Made up file", csv: "label\nFrom file" });
  });

  it("maps a validation error to a message", async () => {
    mocks.createOptionPreset.mockRejectedValue(new ValidationError("The list could not be saved.", { csv: ["Row 2: the value is empty."] }));
    const form = new FormData();
    form.set("name", "Made up bad");
    form.set("csv", "value,label\n,x");
    expect(await createOptionPresetAction(form)).toMatchObject({ ok: false, error: "The list could not be saved." });
  });

  it("a file over 5 MB is refused", async () => {
    const form = new FormData();
    form.set("name", "Made up big");
    form.set("file", new File(["x".repeat(5_000_001)], "big.csv", { type: "text/csv" }));
    expect(await createOptionPresetAction(form)).toMatchObject({ ok: false, error: "The file is over 5 MB." });
    expect(mocks.createOptionPreset).not.toHaveBeenCalled();
  });

  it("revalidates the forms pages", async () => {
    const form = new FormData();
    form.set("name", "Made up reval");
    form.set("csv", "label\nOne");
    await createOptionPresetAction(form);
    expect(mocks.revalidateForms).toHaveBeenCalledWith(null);
  });
});
