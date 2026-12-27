import type { WizardTemplate } from "./wizard-types";
import { formatDate } from "@/lib/time/format-date";

// Which version of a template the batch takes, and since when: "Version 3, published 12 Dec 2026". Empty for a Word template, whose file is always the newest.
export function templateVersionText({ version, versionAt }: Pick<WizardTemplate, "version" | "versionAt">): string {
  if (version === undefined) return "";
  return "Version " + version + (versionAt ? ", published " + formatDate(new Date(versionAt)) : "");
}
