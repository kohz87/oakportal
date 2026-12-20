import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn(), replaceOptionPresetCsv: vi.fn(), revalidateForms: vi.fn() }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/forms/replace-option-preset-csv", () => ({ replaceOptionPresetCsv: mocks.replaceOptionPresetCsv }));
vi.mock("../_lib/revalidate-forms", () => ({ revalidateForms: mocks.revalidateForms }));

import { replaceOptionPresetAction } from "./replace-option-preset-action";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue({ userId: "u1", workspaceId: "ws1" });
  mocks.replaceOptionPresetCsv.mockResolvedValue({ id: "list_1" });
});

describe("replaceOptionPresetAction", () => {
  it("calls the service with the CSV text", async () => {
    const form = new FormData();
    form.set("presetId", "list_1");
    form.set("csv", "label\nTwo");
    await replaceOptionPresetAction(form);
    expect(mocks.replaceOptionPresetCsv).toHaveBeenCalledWith(expect.anything(), { presetId: "list_1", csv: "label\nTwo" });
  });

  it("reads the uploaded file", async () => {
    const form = new FormData();
    form.set("presetId", "list_1");
    form.set("file", new File(["label\nFrom file"], "list.csv", { type: "text/csv" }));
    await replaceOptionPresetAction(form);
    expect(mocks.replaceOptionPresetCsv).toHaveBeenCalledWith(expect.anything(), { presetId: "list_1", csv: "label\nFrom file" });
  });

  it("maps a validation error to a message", async () => {
    mocks.replaceOptionPresetCsv.mockRejectedValue(new ValidationError("The list could not be replaced.", {}));
    const form = new FormData();
    form.set("presetId", "list_1");
    form.set("csv", "label\nX");
    expect(await replaceOptionPresetAction(form)).toMatchObject({ ok: false, error: "The list could not be replaced." });
  });

  it("a file over 5 MB is refused", async () => {
    const form = new FormData();
    form.set("presetId", "list_1");
    form.set("file", new File(["x".repeat(5_000_001)], "big.csv", { type: "text/csv" }));
    expect(await replaceOptionPresetAction(form)).toMatchObject({ ok: false, error: "The file is over 5 MB." });
    expect(mocks.replaceOptionPresetCsv).not.toHaveBeenCalled();
  });

  it("revalidates the forms pages", async () => {
    const form = new FormData();
    form.set("presetId", "list_1");
    form.set("csv", "label\nOne");
    await replaceOptionPresetAction(form);
    expect(mocks.revalidateForms).toHaveBeenCalledWith(null);
  });
});
