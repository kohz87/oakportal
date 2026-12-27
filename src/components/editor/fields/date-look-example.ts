import type { ASKED_DATE_LOOKS } from "@/lib/templates/field-look/asked-date-looks";
import { dateInLook } from "./date-in-look";

const EXAMPLE = "2026-12-23";

// How a date prints in a look, by an example.
export function dateLookExample(look: (typeof ASKED_DATE_LOOKS)[number]): string {
  return dateInLook(EXAMPLE, look);
}
