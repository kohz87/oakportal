import { randomBytes } from "node:crypto";

let counter = 0;

// cuid-style id: lowercase letters and digits, starts with "c", sortable by creation time.
export function newId(): string {
  counter = (counter + 1) % 46656;
  const time = Date.now().toString(36);
  const seq = counter.toString(36).padStart(3, "0");
  return "c" + time + seq + randomBytes(8).toString("hex");
}
