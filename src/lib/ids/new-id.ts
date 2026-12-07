import { randomBytes } from "node:crypto";

const SEQUENCE_LIMIT = 46656; // 36^3, the room three base-36 digits give

let lastTime = 0;
let counter = 0;

// cuid-style id: lowercase letters and digits, starts with "c", and sorts in the order the ids were made in this process.
// Within one millisecond the counter counts up; past its room the clock part moves on by one, so the order never goes backwards.
export function newId(): string {
  const now = Date.now();
  if (now > lastTime) {
    lastTime = now;
    counter = 0;
  } else {
    counter += 1;
    if (counter >= SEQUENCE_LIMIT) {
      lastTime += 1;
      counter = 0;
    }
  }
  const seq = counter.toString(36).padStart(3, "0");
  return "c" + lastTime.toString(36) + seq + randomBytes(8).toString("hex");
}
