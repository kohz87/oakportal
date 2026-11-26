import type { PillTone } from "@/components/ui";

const TONE_BY_COLOR: Record<string, PillTone> = {
  BLUE: "blue",
  INDIGO: "blue",
  GREEN: "green",
  TEAL: "green",
  RED: "red",
  PINK: "red",
  AMBER: "amber",
  ORANGE: "amber",
  PURPLE: "violet",
};

// Pill colour for a tag colour. Grey is the default.
export function tagTone(color: string): PillTone {
  return TONE_BY_COLOR[color] ?? "grey";
}
