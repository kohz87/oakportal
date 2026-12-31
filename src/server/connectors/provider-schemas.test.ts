import { describe, expect, it } from "vitest";
import { aiConnectorConfigSchema } from "@/lib/ai/ai-connector-config-schema";
import { smtpConfigSchema } from "@/lib/mail/smtp-config-schema";
import { aiValuesSchema, acraValuesSchema, screeningValuesSchema, smtpValuesSchema } from "./provider-schemas";

describe("connector settings", () => {
  it("stores SMTP settings in the shape loadSmtpSettings reads", () => {
    const stored = smtpValuesSchema.parse({
      host: "smtp.harbourline.example",
      port: "587",
      secure: false,
      user: "mailer",
      pass: "not-a-real-password",
      fromAddress: "office@harbourline.example",
      fromName: "Harbourline Logistics",
    });
    expect(smtpConfigSchema.safeParse(JSON.parse(JSON.stringify(stored))).success).toBe(true);
    expect(stored.port).toBe(587);
  });

  it("stores AI settings in the shape getAiProvider reads", () => {
    const stored = aiValuesSchema.parse({
      provider: "openrouter",
      apiKey: "sk-made-up-key",
      defaultModel: "example/model-a",
      purposeModels: { "bizfile-extraction": "example/model-b", unknown: "example/model-c", blank: "" },
    });
    expect(stored.purposeModels).toEqual({ "bizfile-extraction": "example/model-b" });
    expect(aiConnectorConfigSchema.safeParse(JSON.parse(JSON.stringify(stored))).success).toBe(true);
  });

  it("refuses an AI connector with no default model", () => {
    expect(aiValuesSchema.safeParse({ provider: "openrouter", defaultModel: "" }).success).toBe(false);
  });

  it("keeps only the origin of a screening address and refuses plain http", () => {
    const signIn = { accountId: "ZZ-1", username: "zz", password: "k" };
    expect(screeningValuesSchema.parse({ ...signIn, baseUrl: "https://screening.example/some/page" }).baseUrl).toBe("https://screening.example");
    expect(screeningValuesSchema.safeParse({ ...signIn, baseUrl: "http://screening.example" }).success).toBe(false);
    expect(screeningValuesSchema.safeParse({ ...signIn, baseUrl: "http://localhost:8080" }).success).toBe(true);
    // The settings of before, with an API key, are not a sign-in.
    expect(screeningValuesSchema.safeParse({ baseUrl: "https://screening.example", apiKey: "k" }).success).toBe(false);
  });

  it("takes only an optional key for ACRA and still accepts an old saved config with a datasetId", () => {
    expect(acraValuesSchema.parse({ apiKey: "" })).toEqual({ apiKey: "" });
    expect(acraValuesSchema.parse({})).toEqual({ apiKey: "" });
    expect(acraValuesSchema.parse({ datasetId: "d_example-1", apiKey: "k" })).toEqual({ apiKey: "k" });
    expect(acraValuesSchema.safeParse({ datasetId: "bad id; drop", apiKey: "" }).success).toBe(true);
  });

  it("refuses an SMTP from address that is not an email", () => {
    const result = smtpValuesSchema.safeParse({ host: "h", port: 25, secure: false, fromAddress: "not-an-email" });
    expect(result.success).toBe(false);
  });
});
