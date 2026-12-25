import type { TemplateVersionReason } from "@/lib/templates/sections/template-version-reason";

export type ConversionCheck = "untouched" | "edited" | "closed";
export interface CheckedVersion {
  version: number;
  reason: string;
  restoredFrom: number | null;
}

// What a person has done with a converted template, from its versions, oldest first: nothing, saved its text, or said that it is corrected. A version that was put back is again what it was then.
export function conversionCheck(versions: readonly CheckedVersion[]): ConversionCheck {
  const checks = new Map<number, ConversionCheck>();
  let now: ConversionCheck = "untouched";
  for (const { version, reason, restoredFrom } of versions) {
    if (reason === ("restored" satisfies TemplateVersionReason)) now = checks.get(restoredFrom ?? 0) ?? "untouched";
    else if (reason === ("conversion_checked" satisfies TemplateVersionReason)) now = "closed";
    else if (reason === ("saved" satisfies TemplateVersionReason) && now === "untouched") now = "edited";
    checks.set(version, now);
  }
  return now;
}
