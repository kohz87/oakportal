import { describe, expect, it } from "vitest";
import { defaultEngagementTemplateId } from "./default-engagement-template-id";
import { isEngagementLetterTemplate } from "./is-engagement-letter-template";

describe("isEngagementLetterTemplate", () => {
  it("accepts contract and letter templates and engagement-style names filed as Other", () => {
    expect(isEngagementLetterTemplate({ name: "Master Services Agreement", category: "CONTRACT" })).toBe(true);
    expect(isEngagementLetterTemplate({ name: "Engagement letter", category: "LETTER" })).toBe(true);
    expect(isEngagementLetterTemplate({ name: "Engagement letter (demo)", category: "OTHER" })).toBe(true);
    expect(isEngagementLetterTemplate({ name: "Master services agreement", category: "OTHER" })).toBe(true);
    expect(isEngagementLetterTemplate({ name: "LETTER OF ENGAGEMENT", category: "OTHER" })).toBe(true);
    expect(isEngagementLetterTemplate({ name: "Master Service Agreement (MSA)", category: "OTHER" })).toBe(true);
  });

  it("leaves out resolutions, notices and unrelated templates", () => {
    expect(isEngagementLetterTemplate({ name: "Shareholder Resolution - Striking Off", category: "RESOLUTION" })).toBe(false);
    expect(isEngagementLetterTemplate({ name: "Engagement of auditors", category: "RESOLUTION" })).toBe(false);
    expect(isEngagementLetterTemplate({ name: "Notice of annual general meeting", category: "NOTICE" })).toBe(false);
    expect(isEngagementLetterTemplate({ name: "Untitled template", category: "OTHER" })).toBe(false);
  });
});

describe("defaultEngagementTemplateId", () => {
  const t = (id: string, name: string, usable = true) => ({ id, name, usable });
  it("prefers the master services agreement, then an engagement letter, then the first usable one", () => {
    expect(defaultEngagementTemplateId([t("a", "Engagement letter"), t("b", "Master Services Agreement (MSA)")])).toBe("b");
    expect(defaultEngagementTemplateId([t("a", "Consent letter"), t("b", "Engagement letter")])).toBe("b");
    expect(defaultEngagementTemplateId([t("a", "Consent letter"), t("b", "Other letter")])).toBe("a");
  });

  it("skips templates that cannot be used yet, and gives none when nothing can", () => {
    expect(defaultEngagementTemplateId([t("a", "Master Services Agreement", false), t("b", "Engagement letter")])).toBe("b");
    expect(defaultEngagementTemplateId([t("a", "Master Services Agreement", false)])).toBeNull();
    expect(defaultEngagementTemplateId([])).toBeNull();
  });
});
