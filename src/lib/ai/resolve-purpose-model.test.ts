import { describe, expect, it } from "vitest";
import { resolvePurposeModel } from "./resolve-purpose-model";

describe("resolvePurposeModel", () => {
  const config = { defaultModel: "example/model-a", purposeModels: { "bizfile-extraction": "example/model-b" } };

  it("uses the purpose's own model when one is set", () => {
    expect(resolvePurposeModel(config, "bizfile-extraction")).toBe("example/model-b");
  });

  it("uses the default model for any other purpose or when none is given", () => {
    expect(resolvePurposeModel(config, "drafting")).toBe("example/model-a");
    expect(resolvePurposeModel({ defaultModel: "example/model-a" }, "bizfile-extraction")).toBe("example/model-a");
  });
});
