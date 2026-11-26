import { DEFAULT_MARGINS, type PageMargins } from "@/lib/templates/template-page-css";
import { pageMarginsSchema } from "./schemas";

// Page margins from the stored JSON, or the defaults when the stored value is not valid.
export function marginsOf(value: unknown): PageMargins {
  const parsed = pageMarginsSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_MARGINS;
}
