import { pad2 } from "./pad-2";
import { singaporeParts } from "./singapore-parts";

// A moment as Singapore wall-clock text, "YYYY-MM-DDTHH:mm" (24-hour): the shape the date-and-time box takes and posts.
export function singaporeLocalMoment(moment: Date): string {
  const p = singaporeParts(moment);
  return p.year + "-" + pad2(p.month) + "-" + pad2(p.day) + "T" + pad2(p.hour) + ":" + pad2(p.minute);
}
