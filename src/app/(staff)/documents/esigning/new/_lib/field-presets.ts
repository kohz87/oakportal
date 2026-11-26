import type { IconName } from "@/components/ui/icons";
import type { FieldKind } from "./wizard-types";

export interface FieldPreset {
  kind: FieldKind;
  label: string;
  icon: IconName;
  // Default size as fractions of the page.
  width: number;
  height: number;
}

// Field tools in the order the mockup shows them.
export const FIELD_PRESETS: readonly FieldPreset[] = [
  { kind: "SIGNATURE", label: "Signature", icon: "pen", width: 0.3, height: 0.07 },
  { kind: "INITIALS", label: "Initials", icon: "pen", width: 0.12, height: 0.06 },
  { kind: "DATE_SIGNED", label: "Date signed", icon: "cal", width: 0.2, height: 0.05 },
  { kind: "NAME", label: "Full name", icon: "user", width: 0.26, height: 0.05 },
  { kind: "TEXT", label: "Text", icon: "form", width: 0.26, height: 0.05 },
  { kind: "CHECKBOX", label: "Checkbox", icon: "check", width: 0.05, height: 0.04 },
];
