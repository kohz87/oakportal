import { pad2 } from "./pad-2";
import { singaporeParts } from "./singapore-parts";

// The clock time of a moment in Singapore, 24-hour: "14:05".
export function formatClockSgt(d: Date): string {
  const parts = singaporeParts(d);
  return pad2(parts.hour) + ":" + pad2(parts.minute);
}
