import { writeSync } from "node:fs";

export function writeAll(fd: number, buffer: Buffer, length: number): void {
  let offset = 0;
  while (offset < length) offset += writeSync(fd, buffer, offset, length - offset);
}
