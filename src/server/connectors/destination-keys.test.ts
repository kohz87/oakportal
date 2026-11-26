import { describe, expect, it } from "vitest";
import { destinationChanged } from "./destination-keys";

describe("destinationChanged", () => {
  it("counts a new SMTP host, port or TLS setting", () => {
    const saved = { host: "smtp.harbourline.example", port: 587, secure: false, pass: "saved" };
    expect(destinationChanged("SMTP", { ...saved, host: "relay.kopilane.example" }, saved)).toBe(true);
    expect(destinationChanged("SMTP", { ...saved, port: 465 }, saved)).toBe(true);
  });

  it("counts a TLS downgrade on SMTP", () => {
    const saved = { host: "smtp.harbourline.example", port: 465, secure: true };
    expect(destinationChanged("SMTP", { ...saved, secure: false }, saved)).toBe(true);
    expect(destinationChanged("SMTP", { ...saved, secure: "true" }, saved)).toBe(false);
  });

  it("does not count a password change on SMTP, which is not a destination", () => {
    const saved = { host: "smtp.harbourline.example", port: 587, secure: false, pass: "saved" };
    expect(destinationChanged("SMTP", { ...saved, pass: "typed-again" }, saved)).toBe(false);
  });

  it("compares SMTP host case-insensitively and ignores surrounding spaces", () => {
    const saved = { host: "smtp.harbourline.example", port: 587, secure: false };
    expect(destinationChanged("SMTP", { ...saved, host: " SMTP.Harbourline.example " }, saved)).toBe(false);
  });

  it("counts a new AI provider but not a new key", () => {
    expect(destinationChanged("AI", { provider: "other", apiKey: "" }, { provider: "openrouter" })).toBe(true);
    expect(destinationChanged("AI", { provider: "openrouter", apiKey: "new" }, { provider: "openrouter" })).toBe(false);
  });

  it("counts a new MAS endpoint", () => {
    expect(destinationChanged("MAS_RATES", { endpoint: "https://rates.example/v2" }, { endpoint: "https://rates.example/v1" })).toBe(true);
  });

  it("compares the screening base URL by origin only", () => {
    expect(destinationChanged("SCREENING", { baseUrl: "https://screen.example/v2" }, { baseUrl: "https://screen.example" })).toBe(false);
    expect(destinationChanged("SCREENING", { baseUrl: "https://other.example" }, { baseUrl: "https://screen.example" })).toBe(true);
  });

  it("counts a new SharePoint tenant", () => {
    expect(destinationChanged("SHAREPOINT", { tenantId: "t-2" }, { tenantId: "t-1" })).toBe(true);
  });

  it("never counts a change for connectors with a fixed or no destination", () => {
    expect(destinationChanged("ACRA", { apiKey: "x", host: "elsewhere" }, { apiKey: "y" })).toBe(false);
    expect(destinationChanged("STORAGE", { bucket: "b" }, { bucket: "a" })).toBe(false);
    expect(destinationChanged("ACCOUNTING", { x: "1" }, {})).toBe(false);
  });
});
