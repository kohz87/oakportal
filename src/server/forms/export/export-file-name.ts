import { maskSplitIdText } from "@/server/forms/pdf/mask-split-id-text";

// The download name of an export: <form slug>-responses-<yyyy-mm-dd>.xlsx, with the date in Singapore time. The slug keeps only a-z, 0-9 and
// hyphens, with an ID number masked first; "form" stands in when nothing is left.
export function exportFileName(formSlug: string, now: Date): string {
  const slug = maskSplitIdText(formSlug).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "form";
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return slug + "-responses-" + day + ".xlsx";
}
