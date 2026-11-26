import { ICONS, type IconName } from "@/components/ui";

const FALLBACK: IconName = "docs";

/** Narrows a nav icon name to a key of the mockup icon map, falling back to a generic icon. */
export function toIconName(name: string): IconName {
  return Object.hasOwn(ICONS, name) ? (name as IconName) : FALLBACK;
}
