import { describe, expect, it } from "vitest";
import { pickConfiguredModel } from "./pick-configured-model";

const MODELS = ["anthropic/claude-sonnet-4.5", "openai/gpt-4o"];

describe("pickConfiguredModel", () => {
  it("finds the model of the chosen family", () => {
    expect(pickConfiguredModel(MODELS, "gpt")).toBe("openai/gpt-4o");
    expect(pickConfiguredModel(MODELS, "claude")).toBe("anthropic/claude-sonnet-4.5");
  });
  it("returns null for a family the connector does not have, and for auto", () => {
    expect(pickConfiguredModel(MODELS, "gemini")).toBeNull();
    expect(pickConfiguredModel(MODELS, "auto")).toBeNull();
  });
});
