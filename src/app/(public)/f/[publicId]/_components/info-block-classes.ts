import type { InfoBlock } from "@/server/forms/public/public-form-view";

// The class names of an info block's box: the box itself, bare (no box), and a token tint. The tint is a name from the app's six, never a colour.
export function infoBlockClasses(info: InfoBlock, ...more: string[]): string {
  return ["pub-info", ...more, info.bare ? "pub-info-bare" : "", info.tint ? "pub-tint-" + info.tint : ""].filter(Boolean).join(" ");
}
