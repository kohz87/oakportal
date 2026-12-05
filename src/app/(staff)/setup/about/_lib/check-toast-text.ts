import type { UpdateCheck } from "@/lib/version/update-check-types";

// What the Check now toast says: the failure message, "Checked less than a minute ago" when the saved answer was returned, else "Checked for updates".
export function checkToastText(result: { check: UpdateCheck | null; fresh: boolean }): string {
  if (!result.fresh) return "Checked less than a minute ago";
  if (result.check?.status === "unavailable") return result.check.message;
  return "Checked for updates";
}
