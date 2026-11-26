import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { aiModelIdsOf } from "./ai-model-ids-of";
import { assertRequiredSecrets } from "./assert-required-secrets";
import { mergeConnectorValues } from "./merge-connector-values";
import { redactConnectorConfig } from "./redact-connector-config";

describe("saving secrets", () => {
  it("keeps the saved secret when the submitted one is blank", () => {
    const merged = mergeConnectorValues("SMTP", { host: "h", pass: "" }, { host: "old", pass: "saved-pass" });
    expect(merged).toEqual({ host: "h", pass: "saved-pass" });
  });

  it("replaces the saved secret when a new one is typed", () => {
    const merged = mergeConnectorValues("AI", { apiKey: "new-key" }, { apiKey: "old-key" });
    expect(merged.apiKey).toBe("new-key");
  });

  it("drops a secret that is blank and was never saved", () => {
    const merged = mergeConnectorValues("MAS_RATES", { endpoint: "https://x.example", apiKey: "" }, {});
    expect("apiKey" in merged).toBe(false);
  });

  it("refuses a save that leaves a required secret empty", () => {
    expect(() => assertRequiredSecrets("AI", { provider: "openrouter", defaultModel: "m" })).toThrow(ValidationError);
    try {
      assertRequiredSecrets("SHAREPOINT", { clientSecret: "" });
    } catch (err) {
      expect((err as ValidationError).fieldErrors.clientSecret).toEqual(["Enter the client secret."]);
    }
  });

  it("does not require optional secrets", () => {
    expect(() => assertRequiredSecrets("SMTP", { host: "h" })).not.toThrow();
  });

  it("reports which secrets are set without copying their values", () => {
    const redacted = redactConnectorConfig("AI", {
      provider: "openrouter",
      apiKey: "sk-made-up-SECRET",
      defaultModel: "example/model-a",
    });
    expect(redacted.values).toEqual({ provider: "openrouter", defaultModel: "example/model-a" });
    expect(redacted.secretsSet).toEqual({ apiKey: true });
    expect(JSON.stringify(redacted)).not.toContain("sk-made-up-SECRET");
  });

  it("shows no key of a type that has no schema field, however it got there", () => {
    const redacted = redactConnectorConfig("STORAGE", { secretAccessKey: "made-up-SECRET-storage", bucket: "x" });
    expect(redacted.values).toEqual({});
    expect(JSON.stringify(redacted)).not.toContain("made-up-SECRET-storage");
  });

  it("lists the distinct models of an AI connector", () => {
    expect(
      aiModelIdsOf({ defaultModel: "example/model-a", purposeModels: { "bizfile-extraction": "example/model-a" } }),
    ).toEqual(["example/model-a"]);
    expect(
      aiModelIdsOf({ defaultModel: "example/model-a", purposeModels: { "bizfile-extraction": "example/model-b" } }),
    ).toEqual(["example/model-a", "example/model-b"]);
  });
});
