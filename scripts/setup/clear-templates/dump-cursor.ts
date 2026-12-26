import type { FileHandle } from "node:fs/promises";

const WINDOW = 1 << 20;

// Reads a pg_dump file from front to back without holding it all: single bytes, and the numbers and strings as pg_dump writes them. Going past the end is an error, as in a copy that was
// cut short.
export class DumpCursor {
  private window = Buffer.alloc(0);
  private from = 0;
  intSize = 4;
  constructor(
    private readonly file: FileHandle,
    readonly size: number,
    public at = 0,
  ) {}

  async bytes(count: number): Promise<Buffer> {
    if (count < 0 || this.at + count > this.size) throw new Error("The copy is not whole.");
    if (this.at < this.from || this.at + count > this.from + this.window.length) {
      const next = Buffer.alloc(Math.min(Math.max(count, WINDOW), this.size - this.at));
      let read = 0;
      while (read < next.length) {
        const { bytesRead } = await this.file.read(next, read, next.length - read, this.at + read);
        if (bytesRead === 0) throw new Error("The copy is not whole.");
        read += bytesRead;
      }
      this.window = next;
      this.from = this.at;
    }
    const start = this.at - this.from;
    this.at += count;
    return this.window.subarray(start, start + count);
  }

  async byte(): Promise<number> {
    return (await this.bytes(1))[0]!;
  }

  // A sign, then the number with its lowest byte first.
  async int(): Promise<number> {
    const all = await this.bytes(1 + this.intSize);
    let value = 0;
    for (let i = this.intSize; i > 0; i--) value = value * 256 + all[i]!;
    return all[0] ? -value : value;
  }

  // Its length, then the text; a length below nought is none.
  async text(): Promise<string | null> {
    const length = await this.int();
    return length < 0 ? null : (await this.bytes(length)).toString("utf8");
  }

  skip(count: number): void {
    if (count < 0 || this.at + count > this.size) throw new Error("The copy is not whole.");
    this.at += count;
  }
}
