import { describe, expect, it } from "vitest";
import { toPickedFile } from "./add-picked-file";
import { buildUploadForm } from "./build-upload-form";
import type { UploadOptions } from "./upload-options";

const options: UploadOptions = { companyId: "c1", category: "ACCOUNTS_PAYABLE", aiMode: "AI", model: "m1", additionalContext: "Amounts are in SGD", merge: true };

describe("buildUploadForm", () => {
  it("sends every file and each option under the names the action reads", () => {
    const files = [toPickedFile(new File(["a"], "Page 1.png"), "k1"), toPickedFile(new File(["b"], "Page 2.png"), "k2")];
    const form = buildUploadForm(files, options);
    expect(form.getAll("files")).toHaveLength(2);
    expect(form.get("aiMode")).toBe("AI");
    expect(form.get("model")).toBe("m1");
    expect(form.get("additionalContext")).toBe("Amounts are in SGD");
    expect(form.get("mergeIntoOne")).toBe("on");
    expect(form.get("companyId")).toBe("c1");
    expect(form.get("category")).toBe("ACCOUNTS_PAYABLE");
  });

  it("leaves the merge flag out when it is off", () => {
    const form = buildUploadForm([toPickedFile(new File(["a"], "Page 1.png"), "k1")], { ...options, merge: false, aiMode: "NONE" });
    expect(form.get("mergeIntoOne")).toBeNull();
    expect(form.get("aiMode")).toBe("NONE");
  });
});
