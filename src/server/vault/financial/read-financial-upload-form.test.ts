import { describe, expect, it } from "vitest";
import { readFinancialUploadForm } from "./read-financial-upload-form";

describe("readFinancialUploadForm", () => {
  it("reads the files and the options, dropping blank text and empty file slots", async () => {
    const form = new FormData();
    form.append("files", new File([new Uint8Array([1, 2, 3])], "Kopi Lane receipt.png", { type: "image/png" }));
    form.append("files", new File([], "empty.pdf", { type: "application/pdf" }));
    form.append("aiMode", "AI");
    form.append("model", "  openai/gpt-4o-mini ");
    form.append("additionalContext", "   ");
    form.append("mergeIntoOne", "on");
    form.append("companyId", "cmp_1");
    const input = await readFinancialUploadForm(form);
    expect(input.files).toHaveLength(1);
    expect(input.files[0]?.name).toBe("Kopi Lane receipt.png");
    expect(input.files[0]?.bytes.byteLength).toBe(3);
    expect(input.aiMode).toBe("AI");
    expect(input.model).toBe("openai/gpt-4o-mini");
    expect(input.additionalContext).toBeNull();
    expect(input.mergeIntoOne).toBe(true);
    expect(input.companyId).toBe("cmp_1");
    expect(input.contactId).toBeNull();
  });

  it("reads the automatic choice, and treats anything else as upload without AI", async () => {
    const auto = new FormData();
    auto.append("aiMode", "AUTO");
    expect((await readFinancialUploadForm(auto)).aiMode).toBe("AUTO");
    const input = await readFinancialUploadForm(new FormData());
    expect(input.aiMode).toBe("NONE");
    expect(input.files).toEqual([]);
    expect(input.mergeIntoOne).toBe(false);
  });
});
