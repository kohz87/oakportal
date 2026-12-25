import type { TemplateSwitchKind } from "./template-switch-types";

// The words on the button or menu item for each kind of switch, and on the button that confirms it.
export const SWITCH_LABELS: Record<TemplateSwitchKind, string> = {
  use: "Use this one",
  replace: "Use this one",
  back: "Go back to the Word template",
  on: "Turn on",
  off: "Turn off",
};
